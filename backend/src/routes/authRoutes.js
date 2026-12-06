import { Router } from 'express';
import {
  providersHandler,
  registerHandler,
  verifyOtpHandler,
  resendOtpHandler,
  loginHandler,
  logoutHandler,
  meHandler,
  updateProfileHandler,
  changePasswordHandler,
  googleStartHandler,
  googleCallbackHandler,
} from '../controllers/authController.js';
import {
  loginLimiter,
  publicPostLimiter,
  requireAuth,
  verifyCsrf,
} from '../middleware/authMiddleware.js';

const router = Router();

router.get('/auth/providers', providersHandler);
router.post('/auth/register', publicPostLimiter, registerHandler);
router.post('/auth/verify-otp', publicPostLimiter, verifyOtpHandler);
router.post('/auth/resend-otp', publicPostLimiter, resendOtpHandler);
router.post('/auth/login', loginLimiter, loginHandler);
router.post('/auth/logout', logoutHandler);
router.get('/auth/me', requireAuth, meHandler);
router.put('/auth/profile', requireAuth, verifyCsrf, updateProfileHandler);
router.post('/auth/change-password', requireAuth, verifyCsrf, changePasswordHandler);

// Google OAuth 2.0 + PKCE (Arctic)
router.get('/auth/google', googleStartHandler);
router.get('/auth/google/callback', googleCallbackHandler);

export default router;
