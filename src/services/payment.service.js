const reply = require('../utils/reply');
const crypto = require('crypto');
const M = require('../models');
const engine = require('./filterEngine.service');
const Plan = require('../models/plan.model');
const Order = require('../models/order.model');
const Company = require('../models/company.model');
const CreditLedger = require('../models/creditLedger.model');
const audit = require('./audit.service');
const { ApiError, found } = require('../utils/helpers');
const razorpay = require('./razorpay.service');
const list = (model, resource, opts) => async req => ({ list: await engine.search(M[model], resource, req.query, opts) });

exports.plans = async req => reply(await Plan.find({ active: true }));

exports.orders = async req => reply(await Order.find({ companyId: req.user.companyId }).sort({ createdAt: -1 }));

exports.createOrder = async req => {
  const plan = found(await Plan.findOne({ _id: req.body.planId, active: true }), 'Plan');
  const g = await razorpay('/orders', { amount: Math.round(plan.price * 100), currency: 'INR' });
  return reply(await Order.create({ companyId: req.user.companyId, planId: plan._id, amount: plan.price, credits: plan.credits, gatewayId: g.id }), { keyId: process.env.RAZORPAY_KEY_ID }, 201);
};

exports.webhook = async req => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !Buffer.isBuffer(req.body)) throw new ApiError(400, 'Invalid webhook');
  const expected = Buffer.from(crypto.createHmac('sha256', secret).update(req.body).digest('hex'));
  const got = Buffer.from(String(req.headers['x-razorpay-signature'] || ''));
  if (got.length !== expected.length || !crypto.timingSafeEqual(got, expected)) throw new ApiError(400, 'Bad signature');
  const event = JSON.parse(req.body);
  if (event.event === 'order.paid') {
    const o = await Order.findOneAndUpdate({ gatewayId: event.payload.order.entity.id, status: 'created' },
      { status: 'paid', paymentId: event.payload.payment.entity.id }, { new: true });
    if (o) {
      await Company.updateOne({ _id: o.companyId }, { $inc: { credits: o.credits } });
      await CreditLedger.create({ companyId: o.companyId, change: o.credits, reason: 'purchase' });
    }
  }
  return reply(null);
};

exports.adminOrders = list('Order', 'orders');

exports.refund = async req => {
  // claim the order first so two requests cannot refund twice
  const o = found(await M.Order.findOneAndUpdate({ _id: req.params.id, status: 'paid' }, { status: 'refunded' }, { new: true }), 'Paid order');
  try { await razorpay(`/payments/${o.paymentId}/refund`, {}); }
  catch (e) { await M.Order.updateOne({ _id: o._id }, { status: 'paid' }); throw e; }
  await M.Company.updateOne({ _id: o.companyId }, [{ $set: { credits: { $max: [0, { $subtract: ['$credits', o.credits] }] } } }]);
  await M.CreditLedger.create({ companyId: o.companyId, change: -o.credits, reason: 'refund' });
  await audit(req, 'order.refund', o._id); return reply(o);
};
