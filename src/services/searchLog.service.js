const SearchLog = require('../models/searchLog.model');
const configs = require('../filters');
module.exports = (resource, req) => {
  const input = req.method === 'POST' ? req.body : req.query;
  const keys = Object.keys(configs[resource].filters).filter(k => input[k] !== undefined && input[k] !== '');
  const q = input.q ? String(input.q).slice(0, 200).toLowerCase() : null;
  return SearchLog.create({ resource, role: req.user?.role || 'guest', keys, q }).catch(console.error);
};
