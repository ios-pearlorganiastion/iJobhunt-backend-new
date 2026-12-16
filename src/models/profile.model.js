const { ref, str, num, oneOf, file, location, make } = require('./common');

module.exports = make('Profile', { userId: ref('User', { unique: true, required: true }), headline: str(), totalExp: num(), currentCtc: num(), expectedCtc: num(),
  noticePeriod: num(), location, preferredCities: [String], relocate: Boolean, skills: [String], languages: [String], designation: String, employers: [String],
  education: [{ degree: String, institute: String, year: Number, tier: String }], resumeUpdatedAt: Date, verified: Boolean, viewedJobs: [ref('Job')], experience: [{ title: String, company: String, from: Date, to: Date }],
  workModes: [String], visibility: oneOf(['public','hidden'], 'public'), lastActiveAt: { type: Date, default: Date.now },
  completeness: num(), photo: file, video: file, resumes: [file] },
  [{ visibility: 1, 'location.city': 1, totalExp: 1 }, { skills: 1, lastActiveAt: -1 }, { 'location.geo': '2dsphere' }]);
