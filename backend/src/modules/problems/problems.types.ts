import {
  Difficulty,
  VaultLanguage,
  ProblemStatus,
  CodeLanguage,
  NoteType,
  ImportStatus,
} from '../../generated/prisma/enums.js';

export interface CreateProblemDTO {
  slug: string;
  title: string;
  difficulty: Difficulty;
  acceptanceRate?: number;
  description: string;
  constraints?: string[];
  sourceUrl: string;
  tags?: string[];
  relatedProblemIds?: string[];
}

export interface UpdateProblemDTO {
  title?: string;
  difficulty?: Difficulty;
  acceptanceRate?: number;
  description?: string;
  constraints?: string[];
  sourceUrl?: string;
  tags?: string[];
  relatedProblemIds?: string[];
}

export interface SaveNoteDTO {
  type: NoteType;
  body: string;
}

export interface UpdateProgressDTO {
  status?: ProblemStatus;
  language?: VaultLanguage;
  problemReview?: boolean;
  logicReview?: boolean;
  rememberingTest?: boolean;
  notesAdded?: boolean;
  testDraftCode?: string;
  testDurationSeconds?: number;
  testCompletedAt?: string | Date;
}

export interface SaveAttemptDTO {
  code: string;
  language: VaultLanguage;
  durationSeconds: number;
  completedAt?: string | Date;
}

export interface SaveSolutionDTO {
  sourceCode: string;
  language: CodeLanguage;
  submissionDate?: string | Date;
  importedFromLeetcode?: boolean;
}

export interface ProblemImportDTO {
  url: string;
  slug: string;
  title: string;
  language: string;
  code: string;
  notes?: string;
  tags?: string[];
  difficulty: string;
  status?: ImportStatus;
}
