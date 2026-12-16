const { Id, ref, oneOf, make } = require('./common');

module.exports = make('Report', { type: { type: String }, entityId: Id, reason: String, reporterId: ref('User'), status: oneOf(['open','resolved'], 'open') });
