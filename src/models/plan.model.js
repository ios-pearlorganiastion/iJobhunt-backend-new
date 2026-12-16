const { num, make } = require('./common');

module.exports = make('Plan', { name: String, price: num(), credits: num(), active: { type: Boolean, default: true } });
