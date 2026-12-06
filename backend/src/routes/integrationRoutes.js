import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { hmsPushSyncHandler } from '../controllers/integrationController.js';

const hmsPushLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many HMS sync requests. Slow down.' },
});

const router = Router();

router.post('/integrations/hospital-sync', hmsPushLimiter, hmsPushSyncHandler);

export default router;
