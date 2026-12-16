const router = require('express').Router();
const c = require('../controllers/resume.controller');
const { seeker } = require('../middlewares/auth');
const up = require('../middlewares/upload');

router.post('/seeker/resumes', ...seeker, up.resume, c.uploadResume);
router.get('/seeker/resumes/:id/url', ...seeker, c.resumeUrl);
router.delete('/seeker/resumes/:id', ...seeker, c.deleteResume);

module.exports = router;
