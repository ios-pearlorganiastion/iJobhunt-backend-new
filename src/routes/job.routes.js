const router = require('express').Router();
const c = require('../controllers/job.controller');
const { seeker, optionalSeeker, employer, admin } = require('../middlewares/auth');
const up = require('../middlewares/upload');

router.get('/jobs', c.searchPublic);
router.get('/jobs/:id', c.getPublic);
router.get('/seeker/jobs', optionalSeeker, c.searchForSeeker);
router.get('/seeker/jobs/recommended', ...seeker, c.recommended);
router.get('/seeker/jobs/:id', optionalSeeker, c.viewJob);
router.get('/employer/jobs', ...employer, c.listJobs);
router.post('/employer/jobs', ...employer, c.createJob);
router.put('/employer/jobs/:id', ...employer, c.updateJob);
router.delete('/employer/jobs/:id', ...employer, c.deleteJob);
router.post('/employer/jobs/:id/media', ...employer, up.video, c.jobMedia);
router.get('/admin/jobs', ...admin, c.adminList);
router.patch('/admin/jobs/:id', ...admin, c.moderateJob);

module.exports = router;
