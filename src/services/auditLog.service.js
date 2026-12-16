const M = require('../models');
const engine = require('./filterEngine.service');
const list = (model, resource, opts) => async req => ({ list: await engine.search(M[model], resource, req.query, opts) });

exports.auditLogs = list('AuditLog', 'audit');
