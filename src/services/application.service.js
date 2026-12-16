const reply = require('../utils/reply');
const Profile = require('../models/profile.model');
const Job = require('../models/job.model');
const Application = require('../models/application.model');
const Notification = require('../models/notification.model');
const M = require('../models');
const { ApiError, found, pick, toArray } = require('../utils/helpers');
const files = require('./upload.service');
const engine = require('./filterEngine.service');
const list = (model, resource, opts) => async req => ({ list: await engine.search(M[model], resource, req.query, opts) });
const me = async req => found(await Profile.findOne({ userId: req.user._id }), 'Profile');
const ownJob = async req => found(await Job.findOne({ _id: req.params.id, companyId: req.user.companyId, status: { $ne: 'deleted' } }), 'Job');
const ownApplication = async req => found(await Application.findOne({ _id: req.params.id, companyId: req.user.companyId }), 'Application');

exports.apply = async req => {
  const p = await me(req), job = found(await Job.findOne({ _id: req.params.id, status: 'live' }), 'Job');
  const resume = req.body.resumeId ? p.resumes.id(req.body.resumeId) : p.resumes.at(-1);
  if (!resume) throw new ApiError(400, 'Upload a resume first');
  const answers = toArray(req.body.answers);
  if (answers.length < job.questions.length) throw new ApiError(400, 'Answer all screening questions');
  const matchScore = job.skills.length ? Math.round(100 * job.skills.filter(s => p.skills.includes(s)).length / job.skills.length) : 0;
  const a = await Application.create({ jobId: job._id, companyId: job.companyId, profileId: p._id, resume: resume.toObject(), answers, matchScore,
    skills: p.skills, totalExp: p.totalExp, city: p.location?.city, noticePeriod: p.noticePeriod, expectedCtc: p.expectedCtc, history: [{ status: 'applied', at: new Date() }] });
  await Job.updateOne({ _id: job._id }, { $inc: { applicantCount: 1 } });
  return reply(a, {}, 201);
};

exports.mine = async req => {
  const filter = { profileId: (await me(req))._id };
  if (req.query.status) filter.status = { $in: toArray(req.query.status) };
  return reply(await Application.find(filter).select('-notes -tags').sort({ appliedAt: -1 }).populate('jobId', 'title companyName status'));
};

exports.applicants = async req => {
  const job = await ownJob(req);
  return { list: await engine.search(Application, 'applicants', req.query, { base: { jobId: job._id }, populate: { path: 'profileId', select: 'headline skills totalExp userId', populate: { path: 'userId', select: 'name email mobile' } } }) };
};

exports.resume = async req => reply({ url: files.signedUrl((await ownApplication(req)).resume) });

exports.updateApplication = async req => {
  const a = await ownApplication(req), before = a.status;
  a.set(pick(req.body, ['status','tags','notes']));
  if (a.status !== before) a.history.push({ status: a.status, at: new Date() });
  await a.save();
  if (a.status !== before) {
    const p = await Profile.findById(a.profileId);
    await Notification.create({ userId: p.userId, title: `Application status: ${a.status}`, data: { applicationId: a._id } });
  }
  return reply(a);
};

exports.adminList = list('Application', 'applications');
