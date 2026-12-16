const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { ApiError } = require('../utils/helpers');
exports.protect = async (req, res, next) => {
  let p;
  try { p = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), process.env.JWT_SECRET); }
  catch { throw new ApiError(401, 'Login required'); }
  const user = await User.findById(p.id);
  if (!user || user.status !== 'active' || user.tokenVersion !== p.v) throw new ApiError(401, 'Session expired');
  if (user.isEmailVerified === false) throw new ApiError(403, 'Please verify your email OTP first', { requiresOtp: true });
  req.user = user; next();
};
exports.allow = (...roles) => (req, res, next) => { if (!roles.includes(req.user.role)) throw new ApiError(403, 'Forbidden'); next(); };

const hasBearerToken = req => {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  return Boolean(token && token !== 'null' && token !== 'undefined');
};
exports.optionalAuth = async (req, res, next) => {
  if (!hasBearerToken(req)) return next();
  await exports.protect(req, res, next);
};
exports.seeker = [exports.protect, exports.allow('seeker')];
exports.optionalSeeker = async (req, res, next) => {
  if (!hasBearerToken(req)) return next();
  await exports.protect(req, res, () => exports.allow('seeker')(req, res, next));
};
exports.employer = [exports.protect, exports.allow('employer')];
exports.admin = [exports.protect, exports.allow('admin'), (req, res, next) => {
  if (process.env.NODE_ENV === 'production' && !req.user.totpEnabled) throw new ApiError(403, 'Enable 2FA first');
  next();
}];
