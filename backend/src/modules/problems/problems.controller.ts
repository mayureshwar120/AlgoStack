import { Response, NextFunction } from 'express';
import { asyncHandler } from '../../middleware/async.middleware.js';
import { sendSuccess } from '../../utils/response.js';
import { AuthenticatedRequest } from '../../middleware/auth.middleware.js';
import { problemsService } from './problems.service.js';

export const listProblemsController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const problems = await problemsService.listProblems(userId);
    return sendSuccess(res, problems, 200, 'Problems catalog retrieved successfully');
  }
);

export const getProblemController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const id = req.params.id as string;
    const problem = await problemsService.getProblem(id, userId);
    return sendSuccess(res, problem, 200, 'Problem details retrieved successfully');
  }
);

export const getProblemStatementController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const userId = req.user?.id;
    const id = (req.params.id || req.params.slug) as string;
    const statement = await problemsService.getProblemStatement(id, userId);
    return sendSuccess(res, statement, 200, 'Problem statement retrieved successfully');
  }
);

export const createProblemController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const problem = await problemsService.createProblem(userId, req.body);
    return sendSuccess(res, problem, 201, 'Problem created successfully');
  }
);

export const updateProblemController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const id = req.params.id as string;
    const problem = await problemsService.updateProblem(id, userId, req.body);
    return sendSuccess(res, problem, 200, 'Problem updated successfully');
  }
);

export const listNotesController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const problemId = req.params.problemId as string;
    const notes = await problemsService.listNotes(userId, problemId);
    return sendSuccess(res, notes, 200, 'Problem notes retrieved successfully');
  }
);

export const saveNoteController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const problemId = req.params.problemId as string;
    const note = await problemsService.saveNote(userId, problemId, req.body);
    return sendSuccess(res, note, 200, 'Note saved successfully');
  }
);

export const getProgressController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const problemId = req.params.problemId as string;
    const progress = await problemsService.getProgress(userId, problemId);
    return sendSuccess(res, progress, 200, 'Vault progress retrieved successfully');
  }
);

export const updateProgressController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const problemId = req.params.problemId as string;
    const progress = await problemsService.updateProgress(userId, problemId, req.body);
    return sendSuccess(res, progress, 200, 'Vault progress updated successfully');
  }
);

export const completeRememberingTestController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const problemId = req.params.problemId as string;
    const progress = await problemsService.completeRememberingTest(userId, problemId, req.body);
    return sendSuccess(res, progress, 200, 'Remembering test attempt recorded successfully');
  }
);

export const getLatestSolutionController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const problemId = req.params.problemId as string;
    const solution = await problemsService.getLatestSolution(userId, problemId);
    return sendSuccess(res, solution, 200, 'Latest solution code retrieved successfully');
  }
);

export const saveSolutionController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const problemId = req.params.problemId as string;
    const solution = await problemsService.saveSolution(userId, problemId, req.body);
    return sendSuccess(res, solution, 200, 'Solution code saved successfully');
  }
);

export const importProblemController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const userId = req.user!.id;
    const result = await problemsService.importProblem(userId, req.body);
    return sendSuccess(res, result, 200, 'LeetCode problem imported successfully');
  }
);

export const getPracticeProblemController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const problemId = req.params.problemId as string;
    const language = (req.query.language as string) || 'Python';
    const practiceProblem = await problemsService.getOrCreatePracticeProblem(problemId, language, req.user!.id);
    return sendSuccess(res, practiceProblem, 200, 'Practice problem retrieved successfully');
  }
);

export const submitPracticeSolutionController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const { code, language } = req.body;
    const practiceProblemId = req.params.practiceProblemId as string;
    const result = await problemsService.submitPracticeSolution(practiceProblemId, code, language, req.user?.id);
    return sendSuccess(res, result, 200, 'Practice solution evaluated successfully');
  }
);

export const getPracticeProblemSolutionController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const practiceProblemId = req.params.practiceProblemId as string;
    const solution = await problemsService.getPracticeProblemSolution(practiceProblemId, req.user?.id);
    return sendSuccess(res, solution, 200, 'Practice problem solution retrieved successfully');
  }
);

export const getRememberingQuizController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const problemId = req.params.problemId as string;
    const difficulty = ((req.body?.difficulty || req.query?.difficulty) as string) || 'Moderate';
    const isNewTest = req.body?.isNewTest === true || req.query?.isNewTest === 'true';
    const rawTestNumber = req.body?.testNumber ?? req.query?.testNumber;
    const testNumber = rawTestNumber ? parseInt(String(rawTestNumber), 10) : undefined;
    let excludeQuestions: string[] | undefined = req.body?.excludeQuestions;
    if (!excludeQuestions && req.query?.excludeQuestions) {
      try {
        excludeQuestions = JSON.parse(req.query.excludeQuestions as string);
      } catch {
        if (typeof req.query.excludeQuestions === 'string') {
          excludeQuestions = (req.query.excludeQuestions as string).split('|').filter(Boolean);
        }
      }
    }
    const quiz = await problemsService.getOrCreateRememberingQuiz(
      problemId,
      difficulty,
      req.user!.id,
      { isNewTest, testNumber, excludeQuestions }
    );
    return sendSuccess(res, quiz, 200, 'Remembering test quiz retrieved successfully');
  }
);

export const submitRememberingQuizController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const problemId = req.params.problemId as string;
    const { quizId, answers, durationSeconds } = req.body;
    const result = await problemsService.submitRememberingQuiz(
      problemId,
      quizId,
      answers,
      durationSeconds,
      req.user!.id
    );
    return sendSuccess(res, result, 200, 'Remembering test submitted and evaluated successfully');
  }
);

