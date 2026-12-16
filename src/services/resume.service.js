const reply = require('../utils/reply');
const Profile = require('../models/profile.model');
const Application = require('../models/application.model');
const { ApiError, found } = require('../utils/helpers');
const files = require('./upload.service');
const parseResume = require('./resumeParser.service');
const me = async req => found(await Profile.findOne({ userId: req.user._id }), 'Profile');
const score = p => Math.round(100 * [p.headline, p.location?.city, p.skills.length, p.education.length, p.experience.length, p.resumes.length, p.photo?.url, p.expectedCtc].filter(Boolean).length / 8);
const save = async p => { p.completeness = score(p); p.lastActiveAt = new Date(); return p.save(); };

exports.uploadResume = async req => {
  const p = await me(req);
  if (p.resumes.length >= 5) throw new ApiError(400, 'Maximum 5 resumes; delete one first');
  p.resumes.push(await files.upload(req.file, 'resumes', { resource_type: 'raw', type: 'authenticated' }));
  p.resumeUpdatedAt = new Date();
  await parseResume(req.file, p).catch(e => console.error('resume parse failed', e.message));
  return reply((await save(p)).resumes, {}, 201);
};

exports.resumeUrl = async req => reply({ url: files.signedUrl(found((await me(req)).resumes.id(req.params.id), 'Resume')) });

exports.deleteResume = async req => {
  const p = await me(req), r = found(p.resumes.id(req.params.id), 'Resume');
  if (!await Application.exists({ 'resume.publicId': r.publicId })) await files.remove(r);
  r.deleteOne(); return reply((await save(p)).resumes);
};
