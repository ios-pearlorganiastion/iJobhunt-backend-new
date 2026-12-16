const router = require('express').Router();
const c = require('../controllers/taxonomy.controller');

router.get('/taxonomy/:type', c.taxonomy);

const { admin } = require('../middlewares/auth');
const h = require('../controllers/crud.controller')('Taxonomy', ['type','name','aliases','active']);
router.get('/admin/taxonomy', ...admin, h.list);
router.post('/admin/taxonomy', ...admin, h.create);
router.put('/admin/taxonomy/:id', ...admin, h.update);
router.delete('/admin/taxonomy/:id', ...admin, h.remove);

module.exports = router;
