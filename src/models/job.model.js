const { ref, num, oneOf, file, location, make } = require('./common');

module.exports = make('Job', { companyId: ref('Company', { required: true }), companyName: String, companyVerified: Boolean, companyType: String, companySize: String,
  title: { type: String, required: true }, description: { type: String, required: true, maxlength: 20000 }, skills: [String],
  expMin: num(), expMax: num(30), salaryMin: num(), salaryMax: num(), hideSalary: { type: Boolean, default: false }, location,
  workMode: oneOf(['office','remote','hybrid'], 'office'), jobType: oneOf(['fulltime','parttime','contract','internship','freelance'], 'fulltime'),
  shift: oneOf(['day','night','rotational'], 'day'), industry: String, department: String, questions: [String], designation: String, education: [String], easyApply: Boolean, tags: [String], flagged: Boolean, media: [file],
  status: oneOf(['pending','live','paused','closed','expired','rejected','deleted'], 'live'), moderationNote: String,
  postedAt: { type: Date, default: Date.now }, expiresAt: Date, applicantCount: num() },
  [{ status: 1, postedAt: -1 }, { status: 1, 'location.city': 1, workMode: 1, postedAt: -1 }, { status: 1, skills: 1, postedAt: -1 },
   { status: 1, expMin: 1, expMax: 1 }, { companyId: 1, status: 1 }, { 'location.geo': '2dsphere' }]);
