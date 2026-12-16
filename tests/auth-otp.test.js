const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET ||= 'test-jwt-secret';
process.env.JWT_REFRESH_SECRET ||= 'test-refresh-secret';

const User = require('../src/models/user.model');
const Profile = require('../src/models/profile.model');
const mailService = require('../src/services/mail.service');
let sendMailSpy = (...args) => mailService.sendMail(...args);
const origSendMail = mailService.sendMail;
mailService.sendMail = (...args) => sendMailSpy(...args);
const authService = require('../src/services/auth.service');
const { buildOtpEmail } = require('../src/utils/emailTemplates');
const { protect } = require('../src/middlewares/auth');
const errorHandler = require('../src/middlewares/error');
const handle = require('../src/utils/handle');

const sha = v => crypto.createHash('sha256').update(String(v)).digest('hex');

function mockRes() {
  return {
    statusCode: 200,
    cookies: {},
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; },
    cookie(name, value, opts) { this.cookies[name] = { value, opts }; return this; }
  };
}

test('register marks user unverified and returns requiresOtp without session', async t => {
  const orig = {
    createUser: User.create,
    updateUser: User.updateOne,
    createProfile: Profile.create
  };
  t.after(() => {
    User.create = orig.createUser;
    User.updateOne = orig.updateUser;
    Profile.create = orig.createProfile;
    sendMailSpy = (...args) => origSendMail(...args);
  });

  let createdInput;
  let otpUpdate;
  let sentOtp;
  let sentHtml;
  User.create = async data => {
    createdInput = data;
    return { _id: 'u1', id: 'u1', ...data, save: async () => {} };
  };
  User.updateOne = async (_filter, update) => { otpUpdate = update; return { acknowledged: true }; };
  Profile.create = async () => ({ _id: 'p1' });
  sendMailSpy = async (_to, _sub, text, html) => { sentOtp = text; sentHtml = html; };

  const res = mockRes();
  await handle(authService.register)({
    body: { name: 'Jane', email: 'Jane@Example.com', password: 'password123', role: 'seeker' }
  }, res);

  assert.equal(createdInput.isEmailVerified, false);
  assert.equal(res.statusCode, 201);
  assert.equal(res.cookies.refresh, undefined);
  assert.equal(res.body.accessToken, undefined);
  assert.equal(res.body.data.requiresOtp, true);
  assert.equal(res.body.data.email, 'Jane@Example.com');
  assert.match(String(sentOtp), /^Code: \d{6}/);
  assert.match(String(sentHtml), /ijobhunt/);
  assert.match(String(sentHtml), /Hi Jane,/);
  assert.match(String(otpUpdate.otpHash), /^[a-f0-9]{64}$/);
  assert.equal(otpUpdate.otpAttempts, 0);
  assert.ok(otpUpdate.otpExpires > new Date());
});

test('login and protect block unverified user with 403 and requiresOtp', async t => {
  const origFindOne = User.findOne;
  const origFindById = User.findById;
  t.after(() => {
    User.findOne = origFindOne;
    User.findById = origFindById;
  });

  const passwordHash = await bcrypt.hash('password123', 4);
  const unverifiedUser = {
    _id: 'u1',
    id: 'u1',
    email: 'jane@example.com',
    role: 'seeker',
    status: 'active',
    tokenVersion: 0,
    isEmailVerified: false,
    passwordHash
  };

  User.findOne = () => ({ select: async () => unverifiedUser });
  User.findById = async () => unverifiedUser;

  await assert.rejects(
    () => authService.login({ body: { email: 'jane@example.com', password: 'password123' } }),
    err => {
      const res = mockRes();
      errorHandler(err, {}, res, () => {});
      assert.equal(res.statusCode, 403);
      assert.deepEqual(res.body, {
        success: false,
        message: 'Please verify your email OTP first',
        requiresOtp: true
      });
      return true;
    }
  );

  const token = jwt.sign({ id: 'u1', v: 0 }, process.env.JWT_SECRET);
  await assert.rejects(
    () => protect({ headers: { authorization: `Bearer ${token}` } }, mockRes(), () => {}),
    err => {
      const res = mockRes();
      errorHandler(err, {}, res, () => {});
      assert.equal(res.statusCode, 403);
      assert.deepEqual(res.body, {
        success: false,
        message: 'Please verify your email OTP first',
        requiresOtp: true
      });
      return true;
    }
  );
});

test('verifyOtp marks isEmailVerified true and issues accessToken, user, and refresh cookie', async t => {
  const orig = {
    findOneAndUpdate: User.findOneAndUpdate,
    updateProfile: Profile.updateOne
  };
  t.after(() => {
    User.findOneAndUpdate = orig.findOneAndUpdate;
    Profile.updateOne = orig.updateProfile;
  });

  const userDoc = {
    _id: 'u1',
    id: 'u1',
    name: 'Jane',
    email: 'jane@example.com',
    role: 'seeker',
    status: 'active',
    tokenVersion: 0,
    isEmailVerified: false,
    otpHash: sha('123456'),
    saveCalled: false,
    async save() { this.saveCalled = true; }
  };

  User.findOneAndUpdate = () => ({ select: async () => userDoc });
  Profile.updateOne = async () => ({ acknowledged: true });

  const res = mockRes();
  await handle(authService.verifyOtp)({ body: { email: 'jane@example.com', otp: '123456' } }, res);

  assert.equal(userDoc.isEmailVerified, true);
  assert.equal(userDoc.saveCalled, true);
  assert.equal(res.statusCode, 200);
  assert.ok(res.body.accessToken);
  assert.equal(res.body.user.email, 'jane@example.com');
  assert.equal(res.body.user.isEmailVerified, true);
  assert.equal(res.body.data.email, 'jane@example.com');
  assert.ok(res.cookies.refresh?.value);
});

test('protect allows verified and legacy users without isEmailVerified === false', async t => {
  const origFindById = User.findById;
  t.after(() => { User.findById = origFindById; });

  const token = jwt.sign({ id: 'u2', v: 0 }, process.env.JWT_SECRET);
  User.findById = async () => ({ _id: 'u2', id: 'u2', status: 'active', tokenVersion: 0, verified: true });

  let nextCalled = false;
  await protect({ headers: { authorization: `Bearer ${token}` } }, mockRes(), () => { nextCalled = true; });
  assert.equal(nextCalled, true);
});

test('buildOtpEmail renders HTML and escapes user name for reset and register', () => {
  const email = buildOtpEmail({ name: '<script>alert(1)</script>', otp: '482910', purpose: 'reset' });
  assert.equal(email.subject, 'Reset your ijobhunt password');
  assert.match(email.text, /Code: 482910 \(valid 10 minutes\)/);
  assert.match(email.html, /482910/);
  assert.ok(!email.html.includes('<script>'));
  assert.match(email.html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
});
