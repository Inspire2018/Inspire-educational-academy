import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { AuthController } from './auth.controller';
import { validate } from '../../middleware/validate.middleware';
import { loginSchema, refreshTokenSchema, changeCredentialsSchema } from './auth.schema';
import { authenticate } from '../../middleware/auth.middleware';

const router = Router();

import { env } from '../../config/env';

const loginLimiter = env.NODE_ENV !== 'production'
  ? (req: any, res: any, next: any) => next()
  : rateLimit({
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 5, // 5 requests per IP
      message: 'Too many login attempts, please try again after 15 minutes',
      standardHeaders: true,
      legacyHeaders: false,
    });

router.post('/login', loginLimiter, validate(loginSchema), AuthController.login);
router.post('/refresh', validate(refreshTokenSchema), AuthController.refresh);
router.post('/logout', authenticate, AuthController.logout);
router.get('/me', authenticate, AuthController.getMe);
router.post('/change-credentials', authenticate, validate(changeCredentialsSchema), AuthController.changeCredentials);

export default router;
