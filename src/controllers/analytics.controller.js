const service = require('../services/analytics.service');
const handle = require('../utils/handle');

exports.stats = handle(service.stats);
exports.searchReport = handle(service.searchReport);
exports.exportCsv = handle(service.exportCsv);
exports.bulk = handle(service.bulk);
