const router = require('express').Router();
const c = require('../controllers/auditLog.controller');
const { admin } = require('../middlewares/auth');

router.get('/admin/audit-logs', ...admin, c.auditLogs);

module.exports = router;
