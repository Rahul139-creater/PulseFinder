import { Router } from 'express';
import {
  requireAuth,
  requireRole,
  requireHospitalAccess,
  verifyCsrf,
} from '../middleware/authMiddleware.js';
import {
  getHospitalOverviewHandler,
  getHospitalProfileHandler,
  patchHospitalProfileHandler,
  patchHospitalResourceHandler,
  confirmAllResourcesHandler,
  putHospitalBloodHandler,
  listDepartmentsHandler,
  createDepartmentHandler,
  updateDepartmentHandler,
  deleteDepartmentHandler,
  listStaffHandler,
  createStaffHandler,
  toggleStaffActiveHandler,
  deleteStaffHandler,
  listHospitalRequestsHandler,
  patchHospitalRequestHandler,
  listHospitalReferralsHandler,
  createHospitalReferralHandler,
  patchHospitalReferralHandler,
  getHospitalAnalyticsHandler,
} from '../controllers/hospitalController.js';
import {
  getHospitalIntegrationHandler,
  rotateHospitalApiKeyHandler,
  toggleHospitalIntegrationHandler,
} from '../controllers/integrationController.js';

const router = Router();

router.use(
  '/hospital',
  requireAuth,
  requireRole('HOSPITAL_ADMIN', 'HOSPITAL_STAFF'),
  requireHospitalAccess,
  verifyCsrf
);

router.get('/hospital/overview', getHospitalOverviewHandler);
router.get('/hospital/profile', getHospitalProfileHandler);
router.patch('/hospital/profile', requireRole('HOSPITAL_ADMIN'), patchHospitalProfileHandler);
router.get('/hospital/integration', requireRole('HOSPITAL_ADMIN'), getHospitalIntegrationHandler);
router.post('/hospital/integration/key', requireRole('HOSPITAL_ADMIN'), rotateHospitalApiKeyHandler);
router.patch('/hospital/integration/toggle', requireRole('HOSPITAL_ADMIN'), toggleHospitalIntegrationHandler);

router.patch('/hospital/resources/:type', patchHospitalResourceHandler);
router.post('/hospital/resources/confirm-all', confirmAllResourcesHandler);
router.put('/hospital/blood', putHospitalBloodHandler);

router.get('/hospital/departments', listDepartmentsHandler);
router.post('/hospital/departments', requireRole('HOSPITAL_ADMIN'), createDepartmentHandler);
router.patch('/hospital/departments/:id', requireRole('HOSPITAL_ADMIN'), updateDepartmentHandler);
router.delete('/hospital/departments/:id', requireRole('HOSPITAL_ADMIN'), deleteDepartmentHandler);

router.get('/hospital/staff', requireRole('HOSPITAL_ADMIN'), listStaffHandler);
router.post('/hospital/staff', requireRole('HOSPITAL_ADMIN'), createStaffHandler);
router.patch('/hospital/staff/:id', requireRole('HOSPITAL_ADMIN'), toggleStaffActiveHandler);
router.delete('/hospital/staff/:id', requireRole('HOSPITAL_ADMIN'), deleteStaffHandler);

router.get('/hospital/requests', listHospitalRequestsHandler);
router.patch('/hospital/requests/:id', patchHospitalRequestHandler);

router.get('/hospital/referrals', listHospitalReferralsHandler);
router.post('/hospital/referrals', createHospitalReferralHandler);
router.patch('/hospital/referrals/:id', patchHospitalReferralHandler);

router.get('/hospital/analytics', getHospitalAnalyticsHandler);

export default router;
