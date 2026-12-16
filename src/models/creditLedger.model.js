const { ref, make } = require('./common');

module.exports = make('CreditLedger', { companyId: ref('Company'), change: Number, reason: String });
