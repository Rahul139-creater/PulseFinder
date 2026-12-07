import { Router } from 'express';
import {
  getNearbyHospitalsHandler,
  getSuggestHospitalsHandler,
  getHospitalDetailHandler,
  postSosHandler,
  getBloodSearchHandler,
  getPublicMetaHandler,
  getPincodeLookupHandler,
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
import {
  postBloodRequestHandler,
  listBloodRequestsHandler,
  acceptBloodRequestHandler,
  getMyBloodRequestsHandler,
  cancelBloodRequestHandler,
  postDonorHandler,
  getDonorByPhoneHandler,
  toggleDonorAvailabilityHandler,
  deleteDonorByPhoneHandler,
} from '../controllers/bloodController.js';
import {
  postAmbulanceRequestHandler,
  getAmbulanceByIdHandler,
  getDisasterBoardHandler,
} from '../controllers/phase6Controller.js';
import {
  postHospitalRequestHandler,
  getMyHospitalRequestsHandler,
  verifyRegistryLookupHandler,
} from '../controllers/hospitalRegistrationController.js';
import { publicPostLimiter, requireAuth, verifyCsrf } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/public/meta', getPublicMetaHandler);
router.get('/public/pincode/:pincode', getPincodeLookupHandler);
router.get('/public/dev-inbox', getDevInboxHandler);
router.get('/hospitals/suggest', getSuggestHospitalsHandler);
router.get('/hospitals/nearby', getNearbyHospitalsHandler);
router.get('/hospitals/my-requests', requireAuth, getMyHospitalRequestsHandler);
router.get('/hospitals/verify-registry', requireAuth, verifyRegistryLookupHandler);
router.post('/hospitals/request-listing', requireAuth, verifyCsrf, publicPostLimiter, postHospitalRequestHandler);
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

router.get('/blood-requests', listBloodRequestsHandler);
router.get('/blood-requests/mine', getMyBloodRequestsHandler);
router.post('/blood-requests', publicPostLimiter, postBloodRequestHandler);
router.post('/blood-requests/:id/accept', publicPostLimiter, acceptBloodRequestHandler);
router.post('/blood-requests/:id/cancel', publicPostLimiter, cancelBloodRequestHandler);

router.post('/donors', publicPostLimiter, postDonorHandler);
router.get('/donors/me', getDonorByPhoneHandler);
router.patch('/donors/me/availability', publicPostLimiter, toggleDonorAvailabilityHandler);
router.delete('/donors/me', deleteDonorByPhoneHandler);

router.post('/ambulances/request', publicPostLimiter, postAmbulanceRequestHandler);
router.get('/ambulances/:id', getAmbulanceByIdHandler);
router.get('/public/disaster-board', getDisasterBoardHandler);

export default router;
