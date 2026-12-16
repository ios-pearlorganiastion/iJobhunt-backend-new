const router = require('express').Router();

const { admin } = require('../middlewares/auth');
const h = require('../controllers/crud.controller')('Plan', ['name','price','credits','active']);
router.get('/admin/plans', ...admin, h.list);
router.post('/admin/plans', ...admin, h.create);
router.put('/admin/plans/:id', ...admin, h.update);
router.delete('/admin/plans/:id', ...admin, h.remove);

module.exports = router;
