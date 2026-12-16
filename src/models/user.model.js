const { ref, str, num, oneOf, make } = require('./common');

module.exports = make('User', { name: str(), email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  mobile: String, verified: Boolean, isEmailVerified: Boolean, source: str('organic'), otpHash: { type: String, select: false }, otpExpires: Date, otpAttempts: num(), totpSecret: { type: String, select: false }, totpEnabled: Boolean, passwordHash: { type: String, select: false }, role: { type: String, enum: ['seeker','employer','admin'], required: true },
  status: oneOf(['active','suspended','deleted'], 'active'), companyId: ref('Company'), tokenVersion: num(), refreshId: String, lastLoginAt: Date },
  [{ role: 1, status: 1, createdAt: -1 }]);
