const service = require('../services/candidate.service');
const handle = require('../utils/handle');

exports.searchCandidates = handle(service.searchCandidates);
exports.unlock = handle(service.unlock);
exports.outreach = handle(service.outreach);
