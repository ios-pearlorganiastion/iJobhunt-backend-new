const reply = require('../utils/reply');
const Report = require('../models/report.model');
const M = require('../models');
const engine = require('./filterEngine.service');
const audit = require('./audit.service');
const { found } = require('../utils/helpers');
const list = (model, resource, opts) => async req => ({ list: await engine.search(M[model], resource, req.query, opts) });

exports.report = async req => reply(await Report.create({ type: String(req.body.type), entityId: req.body.entityId, reason: String(req.body.reason), reporterId: req.user._id }), {}, 201);

exports.reports = list('Report', 'reports');

exports.resolveReport = async req => {
  const r = found(await M.Report.findByIdAndUpdate(req.params.id, { status: 'resolved' }, { new: true }));
  await audit(req, 'report.resolve', r._id); return reply(r);
};
