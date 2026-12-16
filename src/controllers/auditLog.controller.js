const service = require('../services/auditLog.service');
const handle = require('../utils/handle');

exports.auditLogs = handle(service.auditLogs);
