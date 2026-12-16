const service = require('../services/crud.service');
const handle = require('../utils/handle');
module.exports = (model, fields) => Object.fromEntries(Object.entries(service.crud(model, fields)).map(([k, fn]) => [k, handle(fn)]));
