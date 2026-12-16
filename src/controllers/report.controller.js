const service = require('../services/report.service');
const handle = require('../utils/handle');

exports.report = handle(service.report);
exports.reports = handle(service.reports);
exports.resolveReport = handle(service.resolveReport);
