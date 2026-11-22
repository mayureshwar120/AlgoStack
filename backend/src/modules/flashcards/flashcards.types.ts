export type FlashcardCategory =
  | 'CONCEPT'
  | 'LOGIC'
  | 'ALGORITHM_REASONING'
  | 'PARAMETER_UNDERSTANDING'
  | 'DRY_RUN'
  | 'CODE_UNDERSTANDING'
  | 'EDGE_CASES'
  | 'INPUT_OUTPUT'
  | 'COMPLEXITY'
  | 'PATTERN_RECOGNITION'
  | 'MISTAKE_PREVENTION'
  | 'ALTERNATIVE_REASONING';

export const VALID_FLASHCARD_CATEGORIES: FlashcardCategory[] = [
  'CONCEPT',
  'LOGIC',
  'ALGORITHM_REASONING',
  'PARAMETER_UNDERSTANDING',
  'DRY_RUN',
  'CODE_UNDERSTANDING',
  'EDGE_CASES',
  'INPUT_OUTPUT',
  'COMPLEXITY',
  'PATTERN_RECOGNITION',
  'MISTAKE_PREVENTION',
  'ALTERNATIVE_REASONING',
];

export interface CodeSnippets {
  cpp: string;
  python: string;
  java: string;
  c: string;
}

export interface RawFlashcardAiItem {
  question: string;
  answer: string;
  category: string;
  difficulty?: string;
  timeComplexity?: string;
  spaceComplexity?: string;
  code?: Partial<CodeSnippets>;
}

export interface FlashcardItemDTO {
  id: string;
  deckId: string;
  problemId: string;
  userId: string | null;
  question: string;
  answer: string;
  category: string;
  difficulty: string;
  timeComplexity: string;
  spaceComplexity: string;
  code: CodeSnippets;
  createdAt: string;
}

export interface DeckProblemDTO {
  id: string;
  title: string;
  slug: string;
  difficulty: string;
  cardCount: number;
  flashcards: FlashcardItemDTO[];
}

export interface FlashcardDeckDTO {
  id: string;
  name: string;
  iconName: string;
  problems: DeckProblemDTO[];
  totalCards: number;
}

export interface RecordReviewPayload {
  cardId: string;
  problemId: string;
  isCorrect: boolean;
  responseTimeMs?: number;
}

