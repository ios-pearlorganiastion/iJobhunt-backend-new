const router = require('express').Router();
const c = require('../controllers/user.controller');
const { admin } = require('../middlewares/auth');

router.get('/admin/users', ...admin, c.users);
router.post('/admin/users', ...admin, c.createUser);
router.patch('/admin/users/:id', ...admin, c.updateUser);
router.delete('/admin/users/:id', ...admin, c.deleteUser);
router.post('/admin/users/:id/force-logout', ...admin, c.forceLogout);

module.exports = router;
