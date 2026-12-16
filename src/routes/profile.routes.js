const router = require('express').Router();
const c = require('../controllers/profile.controller');
const { seeker } = require('../middlewares/auth');
const up = require('../middlewares/upload');

router.get('/seeker/profile', ...seeker, c.getProfile);
router.put('/seeker/profile', ...seeker, c.updateProfile);
router.post('/seeker/profile/photo', ...seeker, up.image, c.photo);
router.post('/seeker/profile/video', ...seeker, up.video, c.video);
router.get('/seeker/insights/profile-views', ...seeker, c.views);

module.exports = router;
