const reply = require('../utils/reply');
const Profile = require('../models/profile.model');
const ProfileView = require('../models/profileView.model');
const Company = require('../models/company.model');
const { found, pick } = require('../utils/helpers');
const { normalizeDoc } = require('./normalize.service');
const files = require('./upload.service');
const FIELDS = ['headline','totalExp','currentCtc','expectedCtc','noticePeriod','location','preferredCities','relocate','skills','languages','designation','employers','education','experience','workModes','visibility'];
const me = async req => found(await Profile.findOne({ userId: req.user._id }), 'Profile');
const score = p => Math.round(100 * [p.headline, p.location?.city, p.skills.length, p.education.length, p.experience.length, p.resumes.length, p.photo?.url, p.expectedCtc].filter(Boolean).length / 8);
const save = async p => { p.completeness = score(p); p.lastActiveAt = new Date(); return p.save(); };
const media = (field, resource_type) => async req => {
  const p = await me(req), old = p[field]?.toObject();
  p[field] = await files.upload(req.file, field, { resource_type });
  await save(p); await files.remove(old); return reply(p[field]);
};

exports.getProfile = async req => reply(await me(req));

exports.updateProfile = async req => {
  const p = await me(req);
  p.set(await normalizeDoc(pick(req.body, FIELDS)));
  return reply(await save(p));
};

exports.photo = media('photo', 'image');

exports.video = media('video', 'video');

exports.views = async req => reply(await ProfileView.find({ profileId: (await me(req))._id }).sort({ createdAt: -1 }).limit(50).populate({ path: 'companyId', model: Company, select: 'name logo' }));
