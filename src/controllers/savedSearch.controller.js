const service = require('../services/savedSearch.service');
const handle = require('../utils/handle');

exports.listSaved = handle(service.listSaved);
exports.createSaved = handle(service.createSaved);
exports.deleteSaved = handle(service.deleteSaved);
