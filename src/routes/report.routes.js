const router = require('express').Router();
const c = require('../controllers/report.controller');
const { protect, admin } = require('../middlewares/auth');

router.post('/reports', protect, c.report);
router.get('/admin/reports', ...admin, c.reports);
router.patch('/admin/reports/:id', ...admin, c.resolveReport);

module.exports = router;
