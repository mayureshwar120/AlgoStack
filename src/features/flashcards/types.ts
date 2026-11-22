import { Difficulty } from '../../types/domain';

export interface CodeSnippets {
  cpp: string;
  python: string;
  java: string;
  c: string;
}

export interface FlashCard {
  id: string;
  deckId?: string;
  problemId?: string;
  question: string;
  answer: string;
  category?: string;
  difficulty?: string;
  code: CodeSnippets;
  timeComplexity?: string;
  spaceComplexity?: string;
}

export interface DeckProblem {
  id: string;
  title: string;
  slug?: string;
  difficulty: Difficulty;
  cardCount?: number;
  flashcards: FlashCard[];
}

export interface FlashcardDeck {
  id: string;
  name: string;
  iconName: string;
  problems: DeckProblem[];
  totalCards?: number;
}

