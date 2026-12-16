const service = require('../services/resume.service');
const handle = require('../utils/handle');

exports.uploadResume = handle(service.uploadResume);
exports.resumeUrl = handle(service.resumeUrl);
exports.deleteResume = handle(service.deleteResume);
