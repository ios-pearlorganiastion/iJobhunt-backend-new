const { ref, oneOf, make } = require('./common');

module.exports = make('Order', { companyId: ref('Company'), planId: ref('Plan'), amount: Number, credits: Number, gatewayId: { type: String, unique: true },
  paymentId: String, status: oneOf(['created','paid','refunded','failed'], 'created') }, [{ status: 1, createdAt: -1 }]);
