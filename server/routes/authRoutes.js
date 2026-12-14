import { Router } from 'express';
import {
  getProfile,
  login,
  register,
  updateProfile,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { requireBodyFields } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(authLimiter);

router.post('/register', requireBodyFields(['name', 'email', 'password']), register);
router.post('/login', requireBodyFields(['email', 'password']), login);
router.get('/me', protect, getProfile);
router.put('/profile', protect, requireBodyFields(['name']), updateProfile);

export default router;
