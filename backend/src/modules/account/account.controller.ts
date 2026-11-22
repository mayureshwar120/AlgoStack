import { Response, NextFunction } from 'express';
import { prisma } from '../../utils/prisma.js';
import { logger } from '../../utils/logger.js';
import { sendSuccess } from '../../utils/response.js';
import { asyncHandler } from '../../middleware/async.middleware.js';
import { AuthenticatedRequest } from '../../middleware/auth.middleware.js';

export async function executeAccountReset(userId: string, userEmail?: string) {
  logger.info({ userId, userEmail }, '[Account] Executing full account reset for user');

  await prisma.$transaction(async (tx) => {
    // 1. Delete flashcard reviews & user-generated flashcards
    await tx.flashcardReview.deleteMany({ where: { userId } });
    await tx.flashcard.deleteMany({ where: { userId } });

    // 2. Delete active recall attempts & quizzes progress
    await tx.rememberingAttempt.deleteMany({ where: { userId } });
    await tx.vaultProgress.deleteMany({ where: { userId } });

    // 3. Delete user notes & solutions
    await tx.note.deleteMany({ where: { userId } });
    await tx.userSolution.deleteMany({ where: { userId } });

    // 4. Delete import audit logs
    await tx.problemImport.deleteMany({ where: { userId } });

    // 5. Delete learning achievements & activities
    await tx.learningAchievement.deleteMany({ where: { userId } });
    await tx.learningActivity.deleteMany({ where: { userId } });

    // 6. Delete revision sessions & recommendation events
    await tx.revisionSession.deleteMany({ where: { userId } });
    await tx.recommendationEvent.deleteMany({ where: { userId } });

    // 7. Delete practice problems generated for this user
    await tx.practiceProblem.deleteMany({ where: { userId } });

    // 8. Delete learning tracks & playgrounds
    await tx.learningTrack.deleteMany({ where: { userId } });
    await tx.playground.deleteMany({ where: { userId } });

    // 9. Delete study plan cache
    await tx.studyPlanCache.deleteMany({ where: { userId } });

    // 10. Delete custom problems owned by the user (shared catalog problems with userId: null are preserved)
    await tx.problem.deleteMany({ where: { userId } });

    // 11. Reset user study preferences, dashboard stats, and user settings
    await tx.userStudyPreference.deleteMany({ where: { userId } });
    await tx.dashboardStatistics.deleteMany({ where: { userId } });
    await tx.userSettings.deleteMany({ where: { userId } });
  });

  logger.info({ userId, userEmail }, '[Account] Account reset completed successfully');
}

export const resetAccountController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const userEmail = req.user!.email;

    await executeAccountReset(userId, userEmail);

    return sendSuccess(
      res,
      { reset: true, userId },
      200,
      'Account data has been completely reset to initial clean state.'
    );
  }
);

