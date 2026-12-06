import { Router } from 'express';
import {
  getNearbyHospitalsHandler,
  getSuggestHospitalsHandler,
  getHospitalDetailHandler,
  postSosHandler,
  getBloodSearchHandler,
  getPublicMetaHandler,
  postOtpSendHandler,
  postOtpVerifyHandler,
  postBedRequestHandler,
  getBedRequestByCodeHandler,
  cancelBedRequestByCodeHandler,
  postReportHandler,
  getDevInboxHandler,
  postRegisterHandler,
  postVerifyOtpHandler,
  postGoogleLoginHandler,
  getGoogleAuthUrlHandler,
} from '../controllers/publicController.js';
import { publicPostLimiter } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/public/meta', getPublicMetaHandler);
router.get('/public/dev-inbox', getDevInboxHandler);
router.get('/hospitals/suggest', getSuggestHospitalsHandler);
router.get('/hospitals/nearby', getNearbyHospitalsHandler);
router.get('/hospitals/:slug', getHospitalDetailHandler);
router.post('/sos', postSosHandler);
router.get('/blood/search', getBloodSearchHandler);

router.post('/public/register', publicPostLimiter, postRegisterHandler);
router.post('/public/verify-otp', publicPostLimiter, postVerifyOtpHandler);
router.post('/public/google-login', publicPostLimiter, postGoogleLoginHandler);
router.get('/public/google-auth-url', getGoogleAuthUrlHandler);

router.post('/otp/send', publicPostLimiter, postOtpSendHandler);
router.post('/otp/verify', publicPostLimiter, postOtpVerifyHandler);
router.post('/bed-requests', publicPostLimiter, postBedRequestHandler);
router.get('/bed-requests/:code', getBedRequestByCodeHandler);
router.post('/bed-requests/:code/cancel', cancelBedRequestByCodeHandler);
router.post('/reports', publicPostLimiter, postReportHandler);

export default router;
