const router = require('express').Router();

const { admin } = require('../middlewares/auth');
const h = require('../controllers/crud.controller')('Setting', ['key','value']);
router.get('/admin/settings', ...admin, h.list);
router.post('/admin/settings', ...admin, h.create);
router.put('/admin/settings/:id', ...admin, h.update);
router.delete('/admin/settings/:id', ...admin, h.remove);

module.exports = router;
