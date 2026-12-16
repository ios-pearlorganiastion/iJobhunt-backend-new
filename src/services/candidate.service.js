const reply = require('../utils/reply');
const Company = require('../models/company.model');
const Application = require('../models/application.model');
const Profile = require('../models/profile.model');
const ProfileView = require('../models/profileView.model');
const CreditLedger = require('../models/creditLedger.model');
const User = require('../models/user.model');
const { ApiError, found, toArray } = require('../utils/helpers');
const files = require('./upload.service');
const engine = require('./filterEngine.service');
const { masked } = require('../views/candidate');
const { sendMail } = require('./mail.service');
const company = async req => found(await Company.findById(req.user.companyId), 'Company');
const approved = async req => { const c = await company(req); if (c.verificationStatus !== 'approved') throw new ApiError(403, 'Company is not verified yet'); return c; };

exports.searchCandidates = async req => {
  await approved(req);
  const base = { visibility: 'public' }, c = await company(req), status = req.body.candidateStatus;
  if (status === 'unlocked') base._id = { $in: c.unlocked };
  if (status === 'notViewed') base._id = { $nin: await ProfileView.find({ companyId: c._id }).distinct('profileId') };
  if (status === 'contacted') base._id = { $in: await Application.find({ companyId: c._id, contacted: true }).distinct('profileId') };
  await require('./searchLog.service')('candidates', req);
  const r = await engine.search(Profile, 'candidates', req.body, { base });
  r.items = r.items.map(masked); return { list: r };
};

exports.unlock = async req => {
  const c = await approved(req);
  const p = found(await Profile.findOne({ _id: req.params.profileId, visibility: 'public' }), 'Candidate');
  // single atomic update: never double-charges, never goes below zero
  const paid = await Company.updateOne({ _id: c._id, credits: { $gte: 1 }, unlocked: { $ne: p._id } }, { $inc: { credits: -1 }, $addToSet: { unlocked: p._id } });
  if (paid.modifiedCount) {
    await CreditLedger.create({ companyId: c._id, change: -1, reason: `unlock ${p._id}` });
    await ProfileView.create({ profileId: p._id, companyId: c._id, type: 'unlock' });
  } else if (!await Company.exists({ _id: c._id, unlocked: p._id })) throw new ApiError(402, 'Not enough credits');
  const u = await User.findById(p.userId);
  const resume = p.resumes.at(-1);
  return reply({ profile: masked(p.toObject()), name: u.name, email: u.email, mobile: u.mobile, resumeUrl: resume ? files.signedUrl(resume) : null });
};

exports.outreach = async req => {
  const c = await approved(req), { subject, message } = req.body;
  if (!subject || !message) throw new ApiError(400, 'subject and message required');
  const unlocked = new Set(c.unlocked.map(String));
  const ids = toArray(req.body.profileIds).filter(id => unlocked.has(id));
  const profiles = await Profile.find({ _id: { $in: ids } }).populate('userId', 'email');
  for (const p of profiles) await sendMail(p.userId.email, String(subject).slice(0, 150), String(message).slice(0, 3000));
  await Application.updateMany({ companyId: c._id, profileId: { $in: ids } }, { contacted: true });
  return reply({ sent: profiles.length });
};
