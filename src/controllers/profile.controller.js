const service = require('../services/profile.service');
const handle = require('../utils/handle');

exports.getProfile = handle(service.getProfile);
exports.updateProfile = handle(service.updateProfile);
exports.photo = handle(service.photo);
exports.video = handle(service.video);
exports.views = handle(service.views);
