const router = require('express').Router();
const c = require('../controllers/filter.controller');
const { admin } = require('../middlewares/auth');

router.get('/filters/:resource', c.filters);
router.get('/admin/filters/:resource', ...admin, c.getFilters);
router.put('/admin/filters/:resource', ...admin, c.putFilter);

const h = require('../controllers/crud.controller')('FilterSetting', ['resource','key','enabled','order','label']);
router.get('/admin/filters', ...admin, h.list);
router.post('/admin/filters', ...admin, h.create);
router.put('/admin/filters/:id', ...admin, h.update);
router.delete('/admin/filters/:id', ...admin, h.remove);

module.exports = router;
