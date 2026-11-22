import { Router } from 'express';
import { auth } from '../../middleware/auth.middleware.js';
import { flashcardsController } from './flashcards.controller.js';

export const flashcardsRouter = Router();

// All flashcard operations require authentication
flashcardsRouter.use(auth);

// Decks listing and deck details
flashcardsRouter.get('/decks', flashcardsController.getDecks);
flashcardsRouter.get('/decks/:deckId', flashcardsController.getDeck);

// Problem cards retrieval (returns existing cards from PostgreSQL, or generates initial 25 if 0 cards exist)
flashcardsRouter.get('/problems/:problemId', flashcardsController.getProblemCards);

// Add More Cards (+25 cards up to 100 max, without replacing existing cards)
flashcardsRouter.post('/problems/:problemId/generate', flashcardsController.generateMoreCards);

// Record user review interaction (persists to flashcard_reviews and logs learning_activity)
flashcardsRouter.post('/review', flashcardsController.recordReview);

