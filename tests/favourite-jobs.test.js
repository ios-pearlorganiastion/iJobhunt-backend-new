const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET ||= 'test-jwt-secret';
process.env.JWT_REFRESH_SECRET ||= 'test-refresh-secret';

const app = require('../src/app');
const { Job, FavouriteJob, User } = require('../src/models');

test('favourite job API supports both guest mode and logged-in users', async t => {
  const jobId = '660000000000000000000010';
  const userId = '660000000000000000000001';
  const sampleJob = { _id: jobId, title: 'Backend Node.js Developer', companyName: 'Tata Consultancy Services', status: 'live' };

  const store = [];
  let seq = 1;

  const orig = {
    findOneJob: Job.findOne,
    findFav: FavouriteJob.find,
    findOneAndUpdateFav: FavouriteJob.findOneAndUpdate,
    findOneAndDeleteFav: FavouriteJob.findOneAndDelete,
    createFav: FavouriteJob.create,
    findUserById: User.findById
  };
  t.after(() => {
    Job.findOne = orig.findOneJob;
    FavouriteJob.find = orig.findFav;
    FavouriteJob.findOneAndUpdate = orig.findOneAndUpdateFav;
    FavouriteJob.findOneAndDelete = orig.findOneAndDeleteFav;
    FavouriteJob.create = orig.createFav;
    User.findById = orig.findUserById;
  });

  const matchScope = (doc, filter) => {
    if (filter.userId && String(doc.userId) !== String(filter.userId)) return false;
    if (filter.guestId && doc.guestId !== filter.guestId) return false;
    if (filter.jobId && String(doc.jobId) !== String(filter.jobId)) return false;
    if (filter.$or) {
      return filter.$or.some(cond =>
        (cond.jobId && String(doc.jobId) === String(cond.jobId)) ||
        (cond._id && String(doc._id) === String(cond._id))
      );
    }
    return true;
  };

  Job.findOne = filter => ({
    select: async () => (String(filter._id) === jobId && filter.status === 'live' ? sampleJob : null)
  });

  FavouriteJob.find = filter => ({
    sort() { return this; },
    populate() { return this; },
    lean: async () => store.filter(doc => matchScope(doc, filter)).map(doc => ({ ...doc, jobId: sampleJob }))
  });

  FavouriteJob.findOneAndUpdate = async (filter, update) => {
    let doc = store.find(item => matchScope(item, filter));
    if (!doc) {
      doc = { _id: `66000000000000000000500${seq++}`, ...update.$setOnInsert, createdAt: new Date() };
      store.push(doc);
    }
    return doc;
  };

  FavouriteJob.create = async data => {
    const doc = { _id: `66000000000000000000500${seq++}`, ...data, createdAt: new Date() };
    store.push(doc);
    return doc;
  };

  FavouriteJob.findOneAndDelete = async filter => {
    const idx = store.findIndex(item => matchScope(item, filter));
    if (idx === -1) return null;
    return store.splice(idx, 1)[0];
  };

  User.findById = async id => (
    String(id) === userId
      ? { _id: userId, id: userId, role: 'seeker', status: 'active', tokenVersion: 0, isEmailVerified: true }
      : null
  );

  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}/api/v1`;

  // 1. Guest with no ID gets empty favourites list
  const emptyListRes = await fetch(`${base}/jobs/favourites`);
  const emptyListBody = await emptyListRes.json();
  assert.equal(emptyListRes.status, 200);
  assert.deepEqual(emptyListBody.data, []);

  // 2. Guest adds favourite without passing guestId -> server issues guestId + cookie
  const guestAddRes = await fetch(`${base}/jobs/${jobId}/favourite`, { method: 'POST' });
  const guestAddBody = await guestAddRes.json();
  assert.equal(guestAddRes.status, 201);
  assert.equal(guestAddBody.data.favourited, true);
  assert.equal(guestAddBody.data.jobId, jobId);
  assert.ok(guestAddBody.guestId);
  assert.match(guestAddRes.headers.get('set-cookie') || '', /guestId=/);

  const guestId = guestAddBody.guestId;

  // 3. Guest lists favourites using x-guest-id header
  const guestListRes = await fetch(`${base}/jobs/favourites`, { headers: { 'x-guest-id': guestId } });
  const guestListBody = await guestListRes.json();
  assert.equal(guestListRes.status, 200);
  assert.equal(guestListBody.data.length, 1);
  assert.equal(guestListBody.data[0].job.title, 'Backend Node.js Developer');

  // 4. Guest toggles favourite off then on again
  const toggleOffRes = await fetch(`${base}/jobs/${jobId}/favourite/toggle`, {
    method: 'POST',
    headers: { 'x-guest-id': guestId }
  });
  assert.equal(toggleOffRes.status, 200);
  assert.equal((await toggleOffRes.json()).data.favourited, false);

  const bodyAddRes = await fetch(`${base}/jobs/favourites`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-guest-id': guestId },
    body: JSON.stringify({ jobId })
  });
  assert.equal(bodyAddRes.status, 201);

  const guestDelRes = await fetch(`${base}/jobs/${jobId}/favourite`, {
    method: 'DELETE',
    headers: { 'x-guest-id': guestId }
  });
  assert.equal(guestDelRes.status, 200);

  // 5. Logged-in user adds, lists, and deletes favourite
  const token = jwt.sign({ id: userId, v: 0 }, process.env.JWT_SECRET);
  const authAddRes = await fetch(`${base}/jobs/${jobId}/favourite`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}` }
  });
  const authAddBody = await authAddRes.json();
  assert.equal(authAddRes.status, 201);
  assert.equal(authAddBody.guestId, undefined);

  const authListRes = await fetch(`${base}/jobs/favourites`, {
    headers: { authorization: `Bearer ${token}` }
  });
  const authListBody = await authListRes.json();
  assert.equal(authListRes.status, 200);
  assert.equal(authListBody.data.length, 1);

  const authDelRes = await fetch(`${base}/jobs/favourites/${jobId}`, {
    method: 'DELETE',
    headers: { authorization: `Bearer ${token}` }
  });
  assert.equal(authDelRes.status, 200);

  // 6. Validation errors
  const badIdRes = await fetch(`${base}/jobs/not-an-id/favourite`, { method: 'POST' });
  assert.equal(badIdRes.status, 400);

  const missingJobRes = await fetch(`${base}/jobs/660000000000000000009999/favourite`, { method: 'POST' });
  assert.equal(missingJobRes.status, 404);
});
