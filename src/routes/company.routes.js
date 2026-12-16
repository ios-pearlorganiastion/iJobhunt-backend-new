const router = require('express').Router();
const c = require('../controllers/company.controller');
const { employer, admin } = require('../middlewares/auth');
const up = require('../middlewares/upload');

router.get('/employer/company', ...employer, c.getCompany);
router.put('/employer/company', ...employer, c.updateCompany);
router.post('/employer/company/logo', ...employer, up.image, c.logo);
router.post('/employer/company/video', ...employer, up.video, c.video);
router.post('/employer/company/verify', ...employer, up.document, c.verify);
router.get('/employer/analytics', ...employer, c.analytics);
router.get('/admin/companies', ...admin, c.companies);
router.get('/admin/companies/:id/docs', ...admin, c.companyDocs);
router.patch('/admin/companies/:id/verify', ...admin, c.verifyCompany);
router.post('/admin/companies/:id/credits', ...admin, c.grantCredits);

module.exports = router;
