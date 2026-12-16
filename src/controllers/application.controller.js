const service = require('../services/application.service');
const handle = require('../utils/handle');

exports.apply = handle(service.apply);
exports.mine = handle(service.mine);
exports.applicants = handle(service.applicants);
exports.resume = handle(service.resume);
exports.updateApplication = handle(service.updateApplication);
exports.adminList = handle(service.adminList);
