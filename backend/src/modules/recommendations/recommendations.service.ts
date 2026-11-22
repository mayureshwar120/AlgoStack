import { prisma } from '../../utils/prisma.js';
import { NotFoundError } from '../../utils/errors.js';
import { RecommendationEventType } from '../../generated/prisma/enums.js';

export interface LogEventInput {
  problemId: string;
  videoId: string;
  eventType: RecommendationEventType;
  scoreAtRecommendation?: number;
  positionAtRecommendation?: number;
  query?: string;
}

const db: any = prisma;

export const recommendationsService = {
  async logEvent(userId: string, data: LogEventInput) {
    // 1. Verify problem exists in database
    const problem = await db.problem.findUnique({
      where: { id: data.problemId },
    });
    if (!problem) {
      throw new NotFoundError(`Problem with ID '${data.problemId}' not found.`);
    }

    // 2. Create the event log record
    const event = await db.recommendationEvent.create({
      data: {
        userId,
        problemId: data.problemId,
        videoId: data.videoId,
        eventType: data.eventType,
        scoreAtRecommendation: data.scoreAtRecommendation,
        positionAtRecommendation: data.positionAtRecommendation,
        query: data.query,
      },
    });

    return event;
  },
};
