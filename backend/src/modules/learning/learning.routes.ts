import { Router } from 'express';
import { auth as authMiddleware } from '../../middleware/auth.middleware.js';
import {
  getStudyPlanController,
  refreshStudyPlanController,
  getLearningProfileController,
  getPreferencesController,
  updatePreferencesController,
  submitCheckInController,
  recordFeedbackController,
  logActivityController,
  diagnoseStrugglingController,
  getDashboardOverviewController,
} from './learning.controller.js';

export const learningRouter = Router();

// Protect all learning engine routes
learningRouter.use(authMiddleware);

learningRouter.get('/dashboard-overview', getDashboardOverviewController);
learningRouter.get('/plan', getStudyPlanController);
learningRouter.post('/plan/refresh', refreshStudyPlanController);
learningRouter.get('/profile', getLearningProfileController);
learningRouter.get('/preferences', getPreferencesController);
learningRouter.put('/preferences', updatePreferencesController);
learningRouter.post('/check-in', submitCheckInController);
learningRouter.post('/feedback', recordFeedbackController);
learningRouter.post('/activity', logActivityController);
learningRouter.get('/struggling-analysis', diagnoseStrugglingController);


