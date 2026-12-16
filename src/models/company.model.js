const { ref, num, oneOf, file, make } = require('./common');

module.exports = make('Company', { ownerUserId: ref('User', { unique: true }), name: { type: String, required: true }, website: String, about: String,
  industry: String, size: oneOf(['1-50','51-200','201-1000','1000+'], '1-50'), companyType: oneOf(['startup','mnc','corporate','government','agency'], 'startup'),
  city: String, verificationStatus: oneOf(['unsubmitted','pending','approved','rejected'], 'unsubmitted'), rejectReason: String,
  docs: [file], logo: file, video: file, credits: num(), flagged: Boolean, unlocked: [ref('Profile')] }, [{ verificationStatus: 1, createdAt: -1 }]);
