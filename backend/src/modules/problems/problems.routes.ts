import { Router } from 'express';
import { validate } from '../../middleware/validate.middleware.js';
import { auth as authMiddleware } from '../../middleware/auth.middleware.js';
import {
  getProblemSchema,
  getProblemStatementSchema,
  createProblemSchema,
  updateProblemSchema,
  getNotesSchema,
  saveNoteSchema,
  getProgressSchema,
  updateProgressSchema,
  saveAttemptSchema,
  saveSolutionSchema,
  getSolutionSchema,
  importProblemSchema,
} from './problems.validator.js';
import {
  listProblemsController,
  getProblemController,
  getProblemStatementController,
  createProblemController,
  updateProblemController,
  listNotesController,
  saveNoteController,
  getProgressController,
  updateProgressController,
  completeRememberingTestController,
  getLatestSolutionController,
  saveSolutionController,
  importProblemController,
  getPracticeProblemController,
  submitPracticeSolutionController,
  getPracticeProblemSolutionController,
  getRememberingQuizController,
  submitRememberingQuizController,
} from './problems.controller.js';

export const problemsRouter = Router();

// Apply auth middleware to all problem endpoints
problemsRouter.use(authMiddleware);

// Base Problems CRUD routes
problemsRouter.get('/', listProblemsController);
problemsRouter.post('/', validate(createProblemSchema), createProblemController);
problemsRouter.get('/:id/problem-statement', validate(getProblemStatementSchema), getProblemStatementController);
problemsRouter.get('/:id', validate(getProblemSchema), getProblemController);
problemsRouter.put('/:id', validate(updateProblemSchema), updateProblemController);

// Notes routes
problemsRouter.get('/:problemId/notes', validate(getNotesSchema), listNotesController);
problemsRouter.post('/:problemId/notes', validate(saveNoteSchema), saveNoteController);

// Vault Progress routes
problemsRouter.get('/:problemId/vault-progress', validate(getProgressSchema), getProgressController);
problemsRouter.put('/:problemId/vault-progress', validate(updateProgressSchema), updateProgressController);

// Remembering Test route
problemsRouter.post('/:problemId/remembering-test', validate(saveAttemptSchema), completeRememberingTestController);
problemsRouter.get('/:problemId/remembering-test/quiz', getRememberingQuizController);
problemsRouter.post('/:problemId/remembering-test/quiz', getRememberingQuizController);
problemsRouter.post('/:problemId/remembering-test/quiz/submit', submitRememberingQuizController);

// User solutions routes
problemsRouter.get('/:problemId/solutions', validate(getSolutionSchema), getLatestSolutionController);
problemsRouter.post('/:problemId/solutions', validate(saveSolutionSchema), saveSolutionController);

// Problem Import route
problemsRouter.post('/import', validate(importProblemSchema), importProblemController);

// AI Practice Problem routes
problemsRouter.get('/:problemId/practice', getPracticeProblemController);
problemsRouter.post('/:practiceProblemId/practice/submit', submitPracticeSolutionController);
problemsRouter.get('/:practiceProblemId/practice/solution', getPracticeProblemSolutionController);

