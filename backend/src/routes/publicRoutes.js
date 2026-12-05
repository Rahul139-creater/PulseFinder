import { Router } from 'express';
import {
  getNearbyHospitalsHandler,
  getSuggestHospitalsHandler,
  getHospitalDetailHandler,
  postSosHandler,
  getBloodSearchHandler,
  getPublicMetaHandler,
} from '../controllers/publicController.js';

const router = Router();

router.get('/public/meta', getPublicMetaHandler);
router.get('/hospitals/suggest', getSuggestHospitalsHandler);
router.get('/hospitals/nearby', getNearbyHospitalsHandler);
router.get('/hospitals/:slug', getHospitalDetailHandler);
router.post('/sos', postSosHandler);
router.get('/blood/search', getBloodSearchHandler);

export default router;
