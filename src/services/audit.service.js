const AuditLog = require('../models/auditLog.model');
module.exports = (req, action, entityId, details) => AuditLog.create({ actorId: req.user._id, action, entityId: String(entityId), details, ip: req.ip });
