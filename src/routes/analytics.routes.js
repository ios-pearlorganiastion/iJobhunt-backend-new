const router = require('express').Router();
const c = require('../controllers/analytics.controller');
const { admin } = require('../middlewares/auth');

router.get('/admin/stats', ...admin, c.stats);
router.get('/admin/reports/search', ...admin, c.searchReport);
router.get('/admin/exports/:resource', ...admin, c.exportCsv);
router.post('/admin/bulk', ...admin, c.bulk);

module.exports = router;
