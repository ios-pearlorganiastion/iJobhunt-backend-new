const router = require('express').Router();
const c = require('../controllers/onboarding.controller');

router.get('/onboarding/guest', c.guestFeatures);

module.exports = router;
