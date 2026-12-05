import { Router } from 'express';
import { loginHandler, logoutHandler, meHandler, changePasswordHandler } from '../controllers/authController.js';
import { loginLimiter, requireAuth, verifyCsrf } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/auth/login', loginLimiter, loginHandler);
router.post('/auth/logout', logoutHandler);
router.get('/auth/me', requireAuth, meHandler);
router.post('/auth/change-password', requireAuth, verifyCsrf, changePasswordHandler);

export default router;
