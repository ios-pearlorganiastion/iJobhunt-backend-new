const { make } = require('./common');

module.exports = make('FilterSetting', { resource: String, key: String, enabled: Boolean, order: Number, label: String }, [[{ resource: 1, key: 1 }, { unique: true }]]);
