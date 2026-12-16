const router = require('express').Router();
const c = require('../controllers/favouriteJob.controller');
const { optionalAuth } = require('../middlewares/auth');

router.get('/jobs/favourites', optionalAuth, c.list);
router.post('/jobs/favourites', optionalAuth, c.add);
router.delete('/jobs/favourites/:id', optionalAuth, c.remove);
router.post('/jobs/:id/favourite', optionalAuth, c.add);
router.delete('/jobs/:id/favourite', optionalAuth, c.remove);
router.post('/jobs/:id/favourite/toggle', optionalAuth, c.toggle);

module.exports = router;
