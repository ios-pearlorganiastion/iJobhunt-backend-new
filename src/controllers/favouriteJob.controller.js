const service = require('../services/favouriteJob.service');
const handle = require('../utils/handle');

exports.list = handle(service.list);
exports.add = handle(service.add);
exports.remove = handle(service.remove);
exports.toggle = handle(service.toggle);
