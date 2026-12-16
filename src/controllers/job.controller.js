const service = require('../services/job.service');
const handle = require('../utils/handle');

exports.searchPublic = handle(service.searchPublic);
exports.getPublic = handle(service.getPublic);
exports.searchForSeeker = handle(service.searchForSeeker);
exports.recommended = handle(service.recommended);
exports.viewJob = handle(service.viewJob);
exports.createJob = handle(service.createJob);
exports.listJobs = handle(service.listJobs);
exports.updateJob = handle(service.updateJob);
exports.deleteJob = handle(service.deleteJob);
exports.jobMedia = handle(service.jobMedia);
exports.adminList = handle(service.adminList);
exports.moderateJob = handle(service.moderateJob);
