import { Router } from 'express';
import { auth as authMiddleware } from '../../middleware/auth.middleware.js';
import { resetAccountController } from './account.controller.js';

export const accountRouter = Router();

// Account reset requires authentication
accountRouter.post('/reset', authMiddleware, resetAccountController);

