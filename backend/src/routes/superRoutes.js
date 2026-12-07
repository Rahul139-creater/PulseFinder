import { Router } from 'express';
import { requireAuth, requireRole, verifyCsrf } from '../middleware/authMiddleware.js';
import {
  getSuperHealthHandler,
  listSuperHospitalsHandler,
  createSuperHospitalHandler,
  getSuperHospitalDocumentHandler,
  patchSuperHospitalStatusHandler,
  deleteSuperHospitalHandler,
  listSuperUsersHandler,
  createSuperUserHandler,
  toggleSuperUserActiveHandler,
  listSuperCitiesHandler,
  createSuperCityHandler,
  toggleSuperCityHandler,
  remindHospitalHandler,
  listAuditLogsHandler,
  listAnnouncementsHandler,
  createAnnouncementHandler,
  deleteAnnouncementHandler,
  getSuperSettingsHandler,
  patchSuperSettingsHandler,
  listSuperReportsHandler,
  patchSuperReportHandler,
  getSuperAnalyticsHandler,
} from '../controllers/superController.js';
import {
  getSuperSyncStatusHandler,
  runSuperSyncHandler,
} from '../controllers/integrationController.js';

const router = Router();

router.use('/super', requireAuth, requireRole('SUPER_ADMIN'), verifyCsrf);

router.get('/super/health', getSuperHealthHandler);
router.get('/super/hospitals', listSuperHospitalsHandler);
router.post('/super/hospitals', createSuperHospitalHandler);
router.get('/super/hospitals/:id/document', getSuperHospitalDocumentHandler);
router.patch('/super/hospitals/:id/status', patchSuperHospitalStatusHandler);
router.post('/super/hospitals/:id/remind', remindHospitalHandler);
router.delete('/super/hospitals/:id', deleteSuperHospitalHandler);

router.get('/super/users', listSuperUsersHandler);
router.post('/super/users', createSuperUserHandler);
router.patch('/super/users/:id/toggle', toggleSuperUserActiveHandler);

router.get('/super/cities', listSuperCitiesHandler);
router.post('/super/cities', createSuperCityHandler);
router.patch('/super/cities/:id/toggle', toggleSuperCityHandler);

router.get('/super/audit-logs', listAuditLogsHandler);
router.get('/super/announcements', listAnnouncementsHandler);
router.post('/super/announcements', createAnnouncementHandler);
router.delete('/super/announcements/:id', deleteAnnouncementHandler);

router.get('/super/settings', getSuperSettingsHandler);
router.patch('/super/settings', patchSuperSettingsHandler);

router.get('/super/reports', listSuperReportsHandler);
router.patch('/super/reports/:id', patchSuperReportHandler);
router.get('/super/analytics', getSuperAnalyticsHandler);

router.get('/super/sync/status', getSuperSyncStatusHandler);
router.post('/super/sync/run', runSuperSyncHandler);

export default router;
