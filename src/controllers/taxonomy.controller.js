const service = require('../services/taxonomy.service');
const handle = require('../utils/handle');

exports.taxonomy = handle(service.taxonomy);
