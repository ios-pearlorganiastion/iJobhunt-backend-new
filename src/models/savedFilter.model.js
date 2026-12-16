const { ref, oneOf, make } = require('./common');

module.exports = make('SavedFilter', { userId: ref('User'), resource: oneOf(['jobs','candidates'], 'jobs'), name: String, filters: Object,
  alert: { type: Boolean, default: false }, lastRunAt: { type: Date, default: Date.now } });
