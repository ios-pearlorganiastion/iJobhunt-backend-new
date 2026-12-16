const reply = require('../utils/reply');
const Job = require('../models/job.model');
const Profile = require('../models/profile.model');
const Application = require('../models/application.model');
const Company = require('../models/company.model');
const M = require('../models');
const audit = require('./audit.service');
const engine = require('./filterEngine.service');
const { ApiError, found, pick, toArray } = require('../utils/helpers');
const { normalizeDoc } = require('./normalize.service');
const files = require('./upload.service');
const logSearch = require('./searchLog.service');
const list = (model, resource, opts) => async req => ({ list: await engine.search(M[model], resource, req.query, opts) });
const JOB = ['title','description','skills','expMin','expMax','salaryMin','salaryMax','hideSalary','location','workMode','jobType','shift','industry','department','questions','expiresAt','designation','education','easyApply','tags'];
const me = async req => found(await Profile.findOne({ userId: req.user._id }), 'Profile');
const BANNED = /registration fee|security deposit|earn money fast|pay to apply/i;
const company = async req => found(await Company.findById(req.user.companyId), 'Company');
const approved = async req => { const c = await company(req); if (c.verificationStatus !== 'approved') throw new ApiError(403, 'Company is not verified yet'); return c; };
const ownJob = async req => found(await Job.findOne({ _id: req.params.id, companyId: req.user.companyId, status: { $ne: 'deleted' } }), 'Job');

exports.searchPublic = async req => ({ list: await engine.search(Job, 'jobs', req.query, { base: { status: 'live' }, select: '-description -questions -moderationNote' }) });

exports.getPublic = async req => reply(found(await Job.findOne({ _id: req.params.id, status: 'live' }).select('-moderationNote'), 'Job'));

exports.searchForSeeker = async req => {
  const base = { status: 'live' };
  if (req.user) {
    if (req.query.hideApplied === 'true') base._id = { $nin: await Application.find({ profileId: (await me(req))._id }).distinct('jobId') };
    if (req.query.hideViewed === 'true') base._id = { $nin: [...(base._id?.$nin || []), ...(await me(req)).viewedJobs] };
  }
  await logSearch('jobs', req);
  return { list: await engine.search(Job, 'jobs', req.query, { base, select: '-description -moderationNote' }) };
};

exports.recommended = async req => {
  const p = await me(req);
  const applied = await Application.find({ profileId: p._id }).distinct('jobId');
  return reply(await Job.find({ status: 'live', _id: { $nin: applied }, skills: { $in: p.skills }, expMin: { $lte: p.totalExp } }).sort({ postedAt: -1 }).limit(30));
};

exports.viewJob = async req => {
  const job = found(await Job.findOne({ _id: req.params.id, status: 'live' }).select('-moderationNote'), 'Job');
  if (req.user) await Profile.updateOne({ userId: req.user._id }, { $addToSet: { viewedJobs: job._id } });
  return reply(job);
};

exports.createJob = async req => {
  const c = await approved(req), data = await normalizeDoc(pick(req.body, JOB));
  const status = BANNED.test(`${data.title} ${data.description}`) ? 'pending' : 'live';
  return reply(await Job.create({ ...data, status, companyId: c._id, companyName: c.name, companyVerified: true, companyType: c.companyType, companySize: c.size }), {}, 201);
};

exports.listJobs = async req => reply(await Job.find({ companyId: req.user.companyId, status: req.query.status ? { $in: toArray(req.query.status) } : { $ne: 'deleted' } }).sort({ createdAt: -1 }));

exports.updateJob = async req => {
  await approved(req);
  const job = await ownJob(req), data = await normalizeDoc(pick(req.body, JOB));
  job.set(data);
  const wanted = req.body.status;
  if (['paused','closed'].includes(wanted) && ['live','paused'].includes(job.status)) job.status = wanted;
  else if (wanted === 'live' && job.status === 'paused') job.status = 'live';
  if (job.status === 'rejected' || BANNED.test(`${job.title} ${job.description}`)) job.status = 'pending';
  return reply(await job.save());
};

exports.deleteJob = async req => { const job = await ownJob(req); job.status = 'deleted'; await job.save(); return reply(null); };

exports.jobMedia = async req => {
  const job = await ownJob(req);
  if (job.media.length >= 5) throw new ApiError(400, 'Maximum 5 files per job');
  job.media.push(await files.upload(req.file, 'jobs', { resource_type: req.file?.mimetype.startsWith('video/') ? 'video' : 'image' }));
  return reply((await job.save()).media);
};

exports.adminList = list('Job', 'adminJobs');

exports.moderateJob = async req => {
  const data = pick(req.body, ['status','moderationNote','title','description']);
  const job = found(await M.Job.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true }), 'Job');
  await audit(req, 'job.moderate', job._id, data); return reply(job);
};
