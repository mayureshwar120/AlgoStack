import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth.middleware.js';
import { asyncHandler } from '../../middleware/async.middleware.js';
import { sendSuccess } from '../../utils/response.js';
import { learningService } from './learning.service.js';
import { learningRepository } from './learning.repository.js';

export const getStudyPlanController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const forceRefresh = req.query.refresh === 'true';
    const timeZone = (req.headers['x-timezone'] as string) || (req.query.timeZone as string);
    const plan = await learningService.getStudyPlan(req.user!.id, forceRefresh, timeZone);
    return sendSuccess(res, plan, 200, 'DSA Study Plan retrieved successfully');
  }
);

export const refreshStudyPlanController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const timeZone = (req.headers['x-timezone'] as string) || (req.query.timeZone as string);
    const plan = await learningService.getStudyPlan(req.user!.id, true, timeZone);
    return sendSuccess(res, plan, 200, 'DSA Study Plan regenerated successfully');
  }
);

export const getLearningProfileController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const timeZone = (req.headers['x-timezone'] as string) || (req.query.timeZone as string);
    const profile = await learningService.getLearningProfile(req.user!.id, timeZone);
    return sendSuccess(res, profile, 200, 'Structured DSA Profile retrieved successfully');
  }
);

export const getPreferencesController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const prefs = await learningRepository.getStudyPreferences(req.user!.id);
    return sendSuccess(res, prefs, 200, 'User study preferences retrieved successfully');
  }
);

export const updatePreferencesController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const updated = await learningService.updatePreferences(req.user!.id, req.body);
    return sendSuccess(res, updated, 200, 'User study preferences updated successfully');
  }
);

export const submitCheckInController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const result = await learningService.submitCheckIn(req.user!.id, req.body);
    return sendSuccess(res, result, 200, 'Daily check-in recorded successfully');
  }
);

export const recordFeedbackController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const result = await learningService.recordFeedback(req.user!.id, req.body);
    return sendSuccess(res, result, 200, 'Recommendation feedback recorded');
  }
);

export const logActivityController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const activity = await learningService.logActivity(req.user!.id, req.body);
    return sendSuccess(res, activity, 201, 'Activity logged successfully');
  }
);

export const diagnoseStrugglingController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const topicOrProblem = (req.query.topic as string) || (req.params.topic as string) || 'Arrays';
    const diagnostic = await learningService.diagnoseStruggling(req.user!.id, topicOrProblem);
    return sendSuccess(res, diagnostic, 200, 'Struggling diagnostic retrieved successfully');
  }
);

export const getDashboardOverviewController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const timeZone = (req.headers['x-timezone'] as string) || (req.query.timeZone as string);
    const overview = await learningRepository.getDashboardOverview(req.user!.id, timeZone);
    return sendSuccess(res, overview, 200, 'Dashboard overview retrieved successfully');
  }
);


