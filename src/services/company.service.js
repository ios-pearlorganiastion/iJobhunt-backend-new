const reply = require('../utils/reply');
const Company = require('../models/company.model');
const Job = require('../models/job.model');
const Application = require('../models/application.model');
const M = require('../models');
const engine = require('./filterEngine.service');
const audit = require('./audit.service');
const { ApiError, found, pick } = require('../utils/helpers');
const files = require('./upload.service');
const list = (model, resource, opts) => async req => ({ list: await engine.search(M[model], resource, req.query, opts) });
const company = async req => found(await Company.findById(req.user.companyId), 'Company');
const media = (field, resource_type) => async req => {
  const c = await company(req), old = c[field]?.toObject();
  c[field] = await files.upload(req.file, field, { resource_type });
  await c.save(); await files.remove(old); return reply(c[field]);
};

exports.getCompany = async req => reply(await company(req));

exports.updateCompany = async req => {
  const c = await company(req);
  c.set(pick(req.body, ['name','website','about','industry','size','companyType','city']));
  await c.save();
  await Job.updateMany({ companyId: c._id }, { companyName: c.name, companyType: c.companyType, companySize: c.size });
  return reply(c);
};

exports.logo = media('logo', 'image');

exports.video = media('video', 'video');

exports.verify = async req => {
  const c = await company(req);
  if (c.docs.length >= 5) throw new ApiError(400, 'Maximum 5 documents');
  const isImage = req.file?.mimetype.startsWith('image/');
  c.docs.push(await files.upload(req.file, 'verification', { resource_type: isImage ? 'image' : 'raw', type: 'authenticated' }));
  if (c.verificationStatus !== 'approved') c.verificationStatus = 'pending';
  await c.save(); return reply(c);
};

exports.analytics = async req => reply({
  jobs: await Job.aggregate([{ $match: { companyId: req.user.companyId } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
  funnel: await Application.aggregate([{ $match: { companyId: req.user.companyId } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
  credits: (await company(req)).credits });

exports.companies = list('Company', 'companies');

exports.verifyCompany = async req => {
  const { status, reason } = req.body;
  if (!['approved','rejected'].includes(status) || (status === 'rejected' && !reason)) throw new ApiError(400, 'status approved|rejected (reason needed to reject)');
  const c = found(await M.Company.findByIdAndUpdate(req.params.id, { verificationStatus: status, rejectReason: reason }, { new: true }), 'Company');
  await M.Job.updateMany({ companyId: c._id }, { companyVerified: status === 'approved' });
  await M.Notification.create({ userId: c.ownerUserId, title: `Company ${status}`, data: { reason } });
  await audit(req, `company.${status}`, c._id, { reason }); return reply(c);
};

exports.companyDocs = async req => {
  const c = found(await M.Company.findById(req.params.id), 'Company');
  await audit(req, 'company.viewDocs', c._id);
  return reply(c.docs.map(d => ({ name: d.name, url: files.signedUrl(d) })));
};

exports.grantCredits = async req => {
  const n = Number(req.body.credits);
  if (!Number.isInteger(n) || n <= 0) throw new ApiError(400, 'credits must be a positive integer');
  const c = found(await M.Company.findByIdAndUpdate(req.params.id, { $inc: { credits: n } }, { new: true }), 'Company');
  await M.CreditLedger.create({ companyId: c._id, change: n, reason: 'admin grant' });
  await audit(req, 'credits.grant', c._id, { n }); return reply({ credits: c.credits });
};
