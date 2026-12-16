const service = require('../services/payment.service');
const handle = require('../utils/handle');

exports.plans = handle(service.plans);
exports.orders = handle(service.orders);
exports.createOrder = handle(service.createOrder);
exports.webhook = handle(service.webhook);
exports.adminOrders = handle(service.adminOrders);
exports.refund = handle(service.refund);
