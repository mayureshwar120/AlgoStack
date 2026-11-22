import { apiClient } from '../../../services/apiClient';
import type { FlashcardDeck, FlashCard } from '../types';

export interface ProblemCardsResponse {
  problem: {
    id: string;
    title: string;
    slug: string;
    difficulty: string;
  };
  deck: {
    id: string;
    name: string;
  };
  cards: FlashCard[];
  totalCards: number;
}

export interface AddCardsResponse {
  cards: FlashCard[];
  totalCards: number;
  addedCount: number;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export const flashcardService = {
  async getDecks(): Promise<FlashcardDeck[]> {
    const res = await apiClient<ApiResponse<FlashcardDeck[]>>('/flashcards/decks');
    return res.data;
  },

  async getDeck(deckId: string): Promise<FlashcardDeck> {
    const res = await apiClient<ApiResponse<FlashcardDeck>>(`/flashcards/decks/${deckId}`);
    return res.data;
  },

  async getProblemCards(problemId: string, deckId?: string): Promise<ProblemCardsResponse> {
    const query = deckId ? `?deckId=${encodeURIComponent(deckId)}` : '';
    const res = await apiClient<ApiResponse<ProblemCardsResponse>>(`/flashcards/problems/${problemId}${query}`);
    return res.data;
  },

  async addMoreCards(problemId: string): Promise<AddCardsResponse> {
    const res = await apiClient<ApiResponse<AddCardsResponse>>(`/flashcards/problems/${problemId}/generate`, {
      method: 'POST',
    });
    return res.data;
  },

  async recordReview(payload: {
    cardId: string;
    problemId: string;
    isCorrect: boolean;
    responseTimeMs?: number;
  }): Promise<{ success: boolean; reviewId: string }> {
    const res = await apiClient<ApiResponse<{ success: boolean; reviewId: string }>>('/flashcards/review', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },
};
