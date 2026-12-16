const service = require('../services/filter.service');
const handle = require('../utils/handle');

exports.filters = handle(service.filters);
exports.getFilters = handle(service.getFilters);
exports.putFilter = handle(service.putFilter);
