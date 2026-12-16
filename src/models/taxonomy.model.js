const { make } = require('./common');

module.exports = make('Taxonomy', { type: { type: String, enum: ['skill','city','industry','designation','education','company'] }, name: String,
  aliases: [String], active: { type: Boolean, default: true } }, [[{ type: 1, name: 1 }, { unique: true }]]);
