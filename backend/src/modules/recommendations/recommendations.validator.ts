import { z } from 'zod';

export const logRecommendationEventSchema = z.object({
  body: z.object({
    problemId: z.string().uuid({ message: 'problemId must be a valid UUID' }),
    videoId: z.string().trim().min(1, { message: 'videoId is required' }),
    eventType: z.enum(['IMPRESSION', 'OPEN', 'WATCH_START', 'WATCH_COMPLETE', 'SKIP']),
    scoreAtRecommendation: z.number().int().min(0).max(100).optional(),
    positionAtRecommendation: z.number().int().min(1).optional(),
    query: z.string().trim().max(500).optional(),
  }),
});

