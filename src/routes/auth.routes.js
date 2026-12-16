const router = require('express').Router();
const c = require('../controllers/auth.controller');
const { protect } = require('../middlewares/auth');

router.post('/auth/register', c.register);
router.post('/auth/login', c.login);
router.post('/auth/refresh', c.refresh);
router.post('/auth/otp/send', c.sendOtp);
router.post('/auth/otp/verify', c.verifyOtp);
router.post('/auth/forgot-password', c.sendOtp);
router.post('/auth/reset-password', c.resetPassword);
router.post('/auth/logout', protect, c.logout);
router.post('/auth/change-password', protect, c.changePassword);
router.post('/auth/2fa/setup', protect, c.setup2fa);
router.post('/auth/2fa/enable', protect, c.enable2fa);

module.exports = router;
