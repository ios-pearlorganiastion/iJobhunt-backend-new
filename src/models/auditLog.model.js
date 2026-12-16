const { ref, make } = require('./common');

module.exports = make('AuditLog', { actorId: ref('User'), action: String, entityId: String, details: Object, ip: String }, [{ createdAt: -1 }]);
