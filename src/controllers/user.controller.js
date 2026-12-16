const service = require('../services/user.service');
const handle = require('../utils/handle');

exports.users = handle(service.users);
exports.updateUser = handle(service.updateUser);
exports.deleteUser = handle(service.deleteUser);
exports.forceLogout = handle(service.forceLogout);
exports.createUser = handle(service.createUser);
