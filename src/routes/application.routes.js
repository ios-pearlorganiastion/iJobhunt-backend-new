const router = require('express').Router();
const c = require('../controllers/application.controller');
const { seeker, employer, admin } = require('../middlewares/auth');

router.post('/seeker/jobs/:id/apply', ...seeker, c.apply);
router.get('/seeker/applications', ...seeker, c.mine);
router.get('/employer/jobs/:id/applicants', ...employer, c.applicants);
router.patch('/employer/applications/:id', ...employer, c.updateApplication);
router.get('/employer/applications/:id/resume', ...employer, c.resume);
router.get('/admin/applications', ...admin, c.adminList);

module.exports = router;
