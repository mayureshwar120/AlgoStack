import { Response, NextFunction } from 'express';
import { asyncHandler } from '../../middleware/async.middleware.js';
import { AuthenticatedRequest } from '../../middleware/auth.middleware.js';
import { recommendationsService } from './recommendations.service.js';

export const logRecommendationEventController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const { problemId, videoId, eventType, scoreAtRecommendation, positionAtRecommendation, query } = req.body;

    const event = await recommendationsService.logEvent(userId, {
      problemId,
      videoId,
      eventType,
      scoreAtRecommendation,
      positionAtRecommendation,
      query,
    });

    return res.status(201).json({
      success: true,
      event,
    });
  }
);

