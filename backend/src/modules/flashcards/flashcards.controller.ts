import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth.middleware.js';
import { flashcardsService } from './flashcards.service.js';
import { BadRequestError, UnauthorizedError } from '../../utils/errors.js';

export const flashcardsController = {
  async getDecks(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      if (!userId) throw new UnauthorizedError();

      const decks = await flashcardsService.getDecks(userId);
      res.json({ success: true, data: decks });
    } catch (err) {
      next(err);
    }
  },

  async getDeck(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      if (!userId) throw new UnauthorizedError();

      const deckId = String(req.params.deckId);
      const deck = await flashcardsService.getDeck(userId, deckId);
      res.json({ success: true, data: deck });
    } catch (err) {
      next(err);
    }
  },

  async getProblemCards(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      if (!userId) throw new UnauthorizedError();

      const problemId = String(req.params.problemId);
      const deckId = req.query.deckId ? String(req.query.deckId) : undefined;
      let count: number | undefined;
      if (req.query.count !== undefined) {
        const parsed = Number(req.query.count);
        if (!Number.isInteger(parsed) || parsed < 1 || parsed > 25) {
          throw new BadRequestError('count must be an integer between 1 and 25');
        }
        count = parsed;
      }

      const result = await flashcardsService.getProblemCards(userId, problemId, deckId, count);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async generateMoreCards(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      if (!userId) throw new UnauthorizedError();

      const problemId = String(req.params.problemId);
      let count: number | undefined;
      if (req.body?.count !== undefined) {
        const parsed = Number(req.body.count);
        if (!Number.isInteger(parsed) || parsed < 1 || parsed > 25) {
          throw new BadRequestError('count must be an integer between 1 and 25');
        }
        count = parsed;
      }

      const result = await flashcardsService.addMoreCards(userId, problemId, count);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async recordReview(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      if (!userId) throw new UnauthorizedError();

      const result = await flashcardsService.recordReview(userId, req.body);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },
};

