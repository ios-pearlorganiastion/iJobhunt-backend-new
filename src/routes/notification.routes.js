const router = require('express').Router();
const c = require('../controllers/notification.controller');
const { protect } = require('../middlewares/auth');

router.get('/notifications', protect, c.notifications);
router.patch('/notifications/:id/read', protect, c.readNotification);

module.exports = router;
