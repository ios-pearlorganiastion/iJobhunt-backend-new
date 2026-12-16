const router = require('express').Router();
const c = require('../controllers/payment.controller');
const { employer, admin } = require('../middlewares/auth');

router.get('/employer/plans', ...employer, c.plans);
router.get('/employer/orders', ...employer, c.orders);
router.post('/employer/orders', ...employer, c.createOrder);
router.get('/admin/orders', ...admin, c.adminOrders);
router.post('/admin/orders/:id/refund', ...admin, c.refund);

module.exports = router;
