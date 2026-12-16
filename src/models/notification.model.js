const { ref, make } = require('./common');

module.exports = make('Notification', { userId: ref('User'), title: String, data: Object, read: { type: Boolean, default: false } });
