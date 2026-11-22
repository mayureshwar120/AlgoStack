import { Router } from 'express';
import { validate } from '../../middleware/validate.middleware.js';
import { auth as authMiddleware } from '../../middleware/auth.middleware.js';
import { testAiSchema, recommendTutorialSchema } from './ai.validator.js';
import { testAiController, recommendTutorialController } from './ai.controller.js';

export const aiRouter = Router();

// Protect all AI module routes using the authentication middleware
aiRouter.use(authMiddleware);

// Define POST /test route with request validation
aiRouter.post('/test', validate(testAiSchema), testAiController);

// Define POST /recommend-tutorial route
aiRouter.post('/recommend-tutorial', validate(recommendTutorialSchema), recommendTutorialController);

