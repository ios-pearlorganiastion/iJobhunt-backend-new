const service = require('../services/company.service');
const handle = require('../utils/handle');

exports.getCompany = handle(service.getCompany);
exports.updateCompany = handle(service.updateCompany);
exports.logo = handle(service.logo);
exports.video = handle(service.video);
exports.verify = handle(service.verify);
exports.analytics = handle(service.analytics);
exports.companies = handle(service.companies);
exports.verifyCompany = handle(service.verifyCompany);
exports.companyDocs = handle(service.companyDocs);
exports.grantCredits = handle(service.grantCredits);
