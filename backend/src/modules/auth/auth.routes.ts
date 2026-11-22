import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { validate } from '../../middleware/validate.middleware.js';
import { auth as authMiddleware } from '../../middleware/auth.middleware.js';
import {
  registerSchema,
  loginSchema,
  refreshSchema,
  googleAuthSchema,
  extensionExchangeSchema,
} from './auth.validator.js';
import {
  registerController,
  loginController,
  refreshController,
  logoutController,
  getCurrentUserController,
  googleAuthController,
  googleAuthConfigController,
  createExtensionCodeController,
  exchangeExtensionCodeController,
} from './auth.controller.js';
import { resetAccountController } from '../account/account.controller.js';

export const authRouter = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes window
  max: 30, // Limit each IP to 30 requests per windowMs for auth endpoints
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many authentication attempts from this IP, please try again after 15 minutes',
    code: 'RATE_LIMIT_EXCEEDED',
  },
});

authRouter.post('/register', authLimiter, validate(registerSchema), registerController);
authRouter.post('/login', authLimiter, validate(loginSchema), loginController);
authRouter.get('/google/config', googleAuthConfigController);
authRouter.post('/google', authLimiter, validate(googleAuthSchema), googleAuthController);
authRouter.post('/refresh', authLimiter, validate(refreshSchema), refreshController);
authRouter.post('/logout', logoutController);
authRouter.get('/me', authMiddleware, getCurrentUserController);
authRouter.post('/reset', authMiddleware, resetAccountController);

// Extension authentication handshake
authRouter.post('/extension/code', authLimiter, authMiddleware, createExtensionCodeController);
authRouter.post('/extension/exchange', authLimiter, validate(extensionExchangeSchema), exchangeExtensionCodeController);


