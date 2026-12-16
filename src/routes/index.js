const router = require('express').Router();

router.use(require('./analytics.routes'));
router.use(require('./application.routes'));
router.use(require('./auditLog.routes'));
router.use(require('./auth.routes'));
router.use(require('./candidate.routes'));
router.use(require('./company.routes'));
router.use(require('./favouriteJob.routes'));
router.use(require('./filter.routes'));
router.use(require('./job.routes'));
router.use(require('./notification.routes'));
router.use(require('./onboarding.routes'));
router.use(require('./payment.routes'));
router.use(require('./plan.routes'));
router.use(require('./profile.routes'));
router.use(require('./report.routes'));
router.use(require('./resume.routes'));
router.use(require('./savedSearch.routes'));
router.use(require('./setting.routes'));
router.use(require('./taxonomy.routes'));
router.use(require('./user.routes'));

module.exports = router;
