const reply = require('../utils/reply');
const M = require('../models');
const engine = require('./filterEngine.service');
const audit = require('./audit.service');
const { ApiError, found, toArray } = require('../utils/helpers');
async function setStatus(req, user, status) {
  if (user.id === req.user.id) throw new ApiError(400, 'You cannot change your own status');
  user.status = status; user.tokenVersion++; await user.save();
  if (status !== 'active') {
    await M.Profile.updateOne({ userId: user._id }, { visibility: 'hidden' });
    if (user.companyId) await M.Job.updateMany({ companyId: user.companyId, status: 'live' }, { status: 'paused' });
  }
  await audit(req, `user.${status}`, user._id, { reason: req.body.reason });
}

exports.stats = async req => reply({
  users: await M.User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
  jobs: await M.Job.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
  applications: await M.Application.countDocuments(),
  revenue: (await M.Order.aggregate([{ $match: { status: 'paid' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]))[0]?.total || 0 });

exports.searchReport = async req => {
  const top = stages => M.SearchLog.aggregate([...stages, { $sort: { count: -1 } }, { $limit: 20 }]);
  const group = id => ({ $group: { _id: id, count: { $sum: 1 } } });
  return reply({ filters: await top([{ $unwind: '$keys' }, group('$keys')]), keywords: await top([{ $match: { q: { $ne: null } } }, group('$q')]),
    zeroResults: await top([{ $match: { total: 0 } }, group('$q')]), byRole: await top([group('$role')]) });
};

exports.exportCsv = async req => {
  const cols = { users: ['User', ['name','email','role','status','createdAt']], companies: ['Company', ['name','city','verificationStatus','credits','createdAt']], jobs: ['Job', ['title','companyName','status','applicantCount','createdAt']] };
  const [model, keys] = found(Object.hasOwn(cols, req.params.resource) && cols[req.params.resource], 'Export');
  const rows = await M[model].find(await engine.buildMatch(req.params.resource === 'jobs' ? 'adminJobs' : req.params.resource, req.query)).limit(5000).lean();
  const cell = v => { let s = v instanceof Date ? v.toISOString() : String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  await audit(req, 'export', req.params.resource, { count: rows.length });
  return { file: { name: `${req.params.resource}.csv`, body: [keys.join(','), ...rows.map(r => keys.map(k => cell(r[k])).join(','))].join('\n') } };
};

exports.bulk = async req => {
  const { action, ids } = req.body;
  const map = { approveJobs: ['Job', { status: 'live' }], rejectJobs: ['Job', { status: 'rejected' }], suspendUsers: ['User', { status: 'suspended' }] };
  const [model, set] = found(Object.hasOwn(map, action) && map[action], 'Action');
  const list = toArray(ids);
  if (model === 'User') for (const u of await M.User.find({ _id: { $in: list, $ne: req.user._id } })) await setStatus(req, u, 'suspended');
  else await M.Job.updateMany({ _id: { $in: list } }, set);
  await audit(req, `bulk.${action}`, list.length, { ids: list }); return reply({ count: list.length });
};
