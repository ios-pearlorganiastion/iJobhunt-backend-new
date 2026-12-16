const { ref, num, oneOf, file, make } = require('./common');

module.exports = make('Application', { jobId: ref('Job'), companyId: ref('Company'), profileId: ref('Profile'), resume: file, answers: [String],
  status: oneOf(['applied','viewed','shortlisted','interview','offered','hired','rejected'], 'applied'), history: [{ status: String, at: Date }],
  matchScore: num(), contacted: Boolean, disputed: Boolean, tags: [String], notes: String, skills: [String], totalExp: Number, city: String, noticePeriod: Number, expectedCtc: Number,
  appliedAt: { type: Date, default: Date.now } },
  [[{ jobId: 1, profileId: 1 }, { unique: true }], { jobId: 1, status: 1, appliedAt: -1 }, { profileId: 1, appliedAt: -1 }]);
