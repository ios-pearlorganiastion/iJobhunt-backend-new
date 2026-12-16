const reply = require('../utils/reply');
const M = require('../models');
const audit = require('./audit.service');
const { found, pick } = require('../utils/helpers');
const renormalise = require('./renormalise.service');

exports.crud = (name, fields) => ({
  list: async req => reply(await M[name].find(pick(req.query, ['type','resource'])).limit(500)),
  create: async req => { const d = await M[name].create(pick(req.body, fields)); if (name === 'Taxonomy') renormalise(d); await audit(req, `${name}.create`, d._id); return reply(d, {}, 201); },
  update: async req => { const d = found(await M[name].findByIdAndUpdate(req.params.id, pick(req.body, fields), { new: true, runValidators: true })); if (name === 'Taxonomy') renormalise(d); await audit(req, `${name}.update`, d._id, pick(req.body, fields)); return reply(d); },
  remove: async req => { found(await M[name].findByIdAndDelete(req.params.id)); await audit(req, `${name}.delete`, req.params.id); return reply(null); }
});
