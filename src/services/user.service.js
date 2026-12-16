const reply = require('../utils/reply');
const M = require('../models');
const engine = require('./filterEngine.service');
const audit = require('./audit.service');
const { ApiError, found, pick } = require('../utils/helpers');
const list = (model, resource, opts) => async req => ({ list: await engine.search(M[model], resource, req.query, opts) });
async function setStatus(req, user, status) {
  if (user.id === req.user.id) throw new ApiError(400, 'You cannot change your own status');
  user.status = status; user.tokenVersion++; await user.save();
  if (status !== 'active') {
    await M.Profile.updateOne({ userId: user._id }, { visibility: 'hidden' });
    if (user.companyId) await M.Job.updateMany({ companyId: user.companyId, status: 'live' }, { status: 'paused' });
  }
  await audit(req, `user.${status}`, user._id, { reason: req.body.reason });
}

exports.users = list('User', 'users');

exports.updateUser = async req => {
  const u = found(await M.User.findById(req.params.id), 'User');
  u.set(pick(req.body, ['name','mobile'])); await u.save();
  await audit(req, 'user.update', u._id, pick(req.body, ['name','mobile']));
  if (['active','suspended','deleted'].includes(req.body.status)) await setStatus(req, u, req.body.status);
  return reply(u);
};

exports.deleteUser = async req => { await setStatus(req, found(await M.User.findById(req.params.id), 'User'), 'deleted'); return reply(null); };

exports.forceLogout = async req => {
  found(await M.User.findByIdAndUpdate(req.params.id, { $inc: { tokenVersion: 1 } }), 'User');
  await audit(req, 'user.forceLogout', req.params.id); return reply(null);
};

exports.createUser = async req => {
  const { name, email, password, role } = req.body;
  if (role !== 'admin' || !email || String(password || '').length < 12) throw new ApiError(400, 'role admin, email and 12+ character password required');
  const u = await M.User.create({ name, email, role, verified: true, isEmailVerified: true, passwordHash: await require('bcryptjs').hash(String(password), 12) });
  await audit(req, 'admin.create', u._id); return reply({ id: u._id }, {}, 201);
};
