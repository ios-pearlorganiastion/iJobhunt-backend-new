const service = require('../services/auth.service');
const handle = require('../utils/handle');

exports.register = handle(service.register);
exports.login = handle(service.login);
exports.refresh = handle(service.refresh);
exports.logout = handle(service.logout);
exports.changePassword = handle(service.changePassword);
exports.sendOtp = handle(service.sendOtp);
exports.verifyOtp = handle(service.verifyOtp);
exports.resetPassword = handle(service.resetPassword);
exports.setup2fa = handle(service.setup2fa);
exports.enable2fa = handle(service.enable2fa);
