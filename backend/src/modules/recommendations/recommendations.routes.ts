import { Router } from 'express';
import { validate } from '../../middleware/validate.middleware.js';
import { auth as authMiddleware } from '../../middleware/auth.middleware.js';
import { logRecommendationEventSchema } from './recommendations.validator.js';
import { logRecommendationEventController } from './recommendations.controller.js';

export const recommendationsRouter = Router();

// Secure all recommendation log routes using authentication middleware
recommendationsRouter.use(authMiddleware);

// Define POST /events endpoint
recommendationsRouter.post('/events', validate(logRecommendationEventSchema), logRecommendationEventController);

