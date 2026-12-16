const router = require('express').Router();
const c = require('../controllers/savedSearch.controller');
const { seeker, employer } = require('../middlewares/auth');

router.get('/seeker/saved-filters', ...seeker, c.listSaved);
router.post('/seeker/saved-filters', ...seeker, c.createSaved);
router.delete('/seeker/saved-filters/:id', ...seeker, c.deleteSaved);
router.get('/employer/saved-searches', ...employer, c.listSaved);
router.post('/employer/saved-searches', ...employer, c.createSaved);
router.delete('/employer/saved-searches/:id', ...employer, c.deleteSaved);

module.exports = router;
