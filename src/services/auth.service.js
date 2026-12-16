const reply = require('../utils/reply');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/user.model');
const Profile = require('../models/profile.model');
const Company = require('../models/company.model');
const { ApiError } = require('../utils/helpers');
const { publicUser } = require('../views/user');
const { authenticator } = require('otplib');
const { sendMail } = require('./mail.service');
const { buildOtpEmail } = require('../utils/emailTemplates');
const sha = v => crypto.createHash('sha256').update(String(v)).digest('hex');
const cookie = { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/api/v1/auth' };
async function issue(user, status = 200) {
  user.refreshId = crypto.randomUUID(); user.lastLoginAt = new Date(); await user.save();
  const claims = { id: user.id, v: user.tokenVersion };
  return { data: publicUser(user), extra: { accessToken: jwt.sign(claims, process.env.JWT_SECRET, { expiresIn: '15m' }) }, status, cookie: [jwt.sign({ ...claims, r: user.refreshId }, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' }), { ...cookie, maxAge: 7 * 864e5 }] };
}
async function dispatchOtp(user, purpose = 'verification') {
  const otp = String(crypto.randomInt(100000, 1000000));
  const { subject, text, html } = buildOtpEmail({ name: user.name, otp, purpose });
  await sendMail(user.email, subject, text, html);
  await User.updateOne({ _id: user._id }, { otpHash: sha(otp), otpExpires: new Date(Date.now() + 600000), otpAttempts: 0 });
}

async function consumeOtp(body) {
  const user = await User.findOneAndUpdate({ email: String(body.email || '').toLowerCase(), status: 'active', otpExpires: { $gt: new Date() }, otpAttempts: { $lt: 5 } },
    { $inc: { otpAttempts: 1 } }, { new: true }).select('+otpHash');
  if (!user || user.otpHash !== sha(body.otp)) throw new ApiError(400, 'Invalid or expired code');
  user.otpHash = undefined; user.otpExpires = undefined; user.verified = true; user.isEmailVerified = true;
  return user;
}

exports.register = async req => {
  const { name, email, mobile, password, role, companyName } = req.body;
  if (!['seeker','employer'].includes(role)) throw new ApiError(400, 'role must be seeker or employer');
  if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email) || typeof password !== 'string' || password.length < 8) throw new ApiError(400, 'Valid email and password (8+ chars) required');
  if (role === 'employer' && !companyName) throw new ApiError(400, 'companyName required');
  const user = await User.create({ name, email, mobile, role, verified: false, isEmailVerified: false, passwordHash: await bcrypt.hash(password, 12) });
  if (role === 'seeker') await Profile.create({ userId: user._id });
  else {
    user.companyId = (await Company.create({ ownerUserId: user._id, name: companyName }))._id;
    await user.save();
  }
  try { await dispatchOtp(user, 'register'); } catch (err) { console.error('Failed to send registration OTP:', err); }
  return reply({ requiresOtp: true, email: user.email }, { requiresOtp: true, email: user.email }, 201);
};

exports.login = async req => {
  const user = await User.findOne({ email: String(req.body.email || '').toLowerCase() }).select('+passwordHash +totpSecret');
  if (!user || !await bcrypt.compare(String(req.body.password || ''), user.passwordHash) || user.status !== 'active') throw new ApiError(401, 'Invalid credentials');
  if (user.isEmailVerified === false) throw new ApiError(403, 'Please verify your email OTP first', { requiresOtp: true });
  if (user.totpEnabled && !authenticator.check(String(req.body.totp || ''), user.totpSecret)) throw new ApiError(401, '2FA code required or invalid');
  return issue(user);
};

exports.refresh = async req => {
  let p; try { p = jwt.verify(req.cookies.refresh, process.env.JWT_REFRESH_SECRET); } catch { throw new ApiError(401, 'Login required'); }
  const user = await User.findById(p.id);
  if (!user || user.status !== 'active' || user.tokenVersion !== p.v || user.refreshId !== p.r) throw new ApiError(401, 'Session expired');
  if (user.isEmailVerified === false) throw new ApiError(403, 'Please verify your email OTP first', { requiresOtp: true });
  return issue(user);
};

exports.logout = async req => {
  await User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } });
  return { data: null, clearCookie: cookie };
};

exports.changePassword = async req => {
  const user = await User.findById(req.user._id).select('+passwordHash');
  const { oldPassword, newPassword } = req.body;
  if (!await bcrypt.compare(String(oldPassword), user.passwordHash) || String(newPassword || '').length < 8) throw new ApiError(400, 'Wrong old password or new password too short');
  user.passwordHash = await bcrypt.hash(String(newPassword), 12); user.tokenVersion++;
  return issue(user);
};

exports.sendOtp = async req => {
  const user = await User.findOne({ email: String(req.body.email || '').toLowerCase(), status: 'active' });
  const purpose = String(req.path || '').includes('forgot-password') ? 'reset' : 'verification';
  if (user && !(user.otpExpires > Date.now() + 9 * 60000)) await dispatchOtp(user, purpose);
  return reply(null); // same reply whether or not the account exists
};

exports.verifyOtp = async req => {
  const user = await consumeOtp(req.body);
  await Profile.updateOne({ userId: user._id }, { verified: true });
  const session = await issue(user);
  return { ...session, extra: { ...session.extra, user: session.data } };
};

exports.resetPassword = async req => {
  const password = String(req.body.newPassword || '');
  if (password.length < 8) throw new ApiError(400, 'Password must be 8+ characters');
  const user = await consumeOtp(req.body);
  user.passwordHash = await bcrypt.hash(password, 12); user.tokenVersion++; await user.save();
  return reply(null);
};

exports.setup2fa = async req => {
  if (req.user.totpEnabled) throw new ApiError(400, '2FA already enabled');
  const secret = authenticator.generateSecret();
  await User.updateOne({ _id: req.user._id }, { totpSecret: secret });
  return reply({ secret, uri: authenticator.keyuri(req.user.email, 'JobPortal', secret) });
};

exports.enable2fa = async req => {
  const user = await User.findById(req.user._id).select('+totpSecret');
  if (!user.totpSecret || !authenticator.check(String(req.body.totp), user.totpSecret)) throw new ApiError(400, 'Invalid code');
  user.totpEnabled = true; await user.save(); return reply(null);
};
