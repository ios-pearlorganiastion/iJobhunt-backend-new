const { Schema, make } = require('./common');

module.exports = make('Setting', { key: { type: String, unique: true }, value: Schema.Types.Mixed });
