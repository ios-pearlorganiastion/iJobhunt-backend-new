const router = require('express').Router();
const c = require('../controllers/candidate.controller');
const { employer } = require('../middlewares/auth');
const limit = require('../middlewares/searchLimit');

router.post('/employer/candidates/search', ...employer, limit, c.searchCandidates);
router.post('/employer/candidates/:profileId/unlock', ...employer, limit, c.unlock);
router.post('/employer/outreach', ...employer, limit, c.outreach);

module.exports = router;
