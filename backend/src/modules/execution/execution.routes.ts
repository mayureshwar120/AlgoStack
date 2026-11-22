import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { auth as authMiddleware } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { runExecutionSchema } from './execution.validator.js';
import { runExecutionController } from './execution.controller.js';

export const executionRouter = Router();

const executionLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute window
  max: 15, // Limit each IP to 15 requests per minute
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many code execution requests. Please wait a minute before trying again.',
    code: 'RATE_LIMIT_EXCEEDED',
  },
});

executionRouter.post(
  '/run',
  authMiddleware,
  executionLimiter,
  validate(runExecutionSchema),
  runExecutionController
);

