import { z } from 'zod';
import {
  Difficulty,
  VaultLanguage,
  ProblemStatus,
  CodeLanguage,
  NoteType,
  ImportStatus,
} from '../../generated/prisma/enums.js';

export const getProblemSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1, 'Problem ID or slug is required'),
  }),
});

export const getProblemStatementSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1, 'Problem ID or slug is required'),
  }),
});

export const createProblemSchema = z.object({
  body: z.object({
    slug: z.string().trim().min(1, 'Slug is required'),
    title: z.string().trim().min(1, 'Title is required'),
    difficulty: z.nativeEnum(Difficulty),
    acceptanceRate: z.number().min(0).max(100).optional(),
    description: z.string().min(1, 'Description is required'),
    constraints: z.array(z.string()).optional(),
    sourceUrl: z.string().url('Source URL must be a valid URL'),
    tags: z.array(z.string()).optional(),
    relatedProblemIds: z.array(z.string()).optional(),
  }),
});

export const updateProblemSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1, 'Problem ID is required'),
  }),
  body: z.object({
    title: z.string().trim().min(1).optional(),
    difficulty: z.nativeEnum(Difficulty).optional(),
    acceptanceRate: z.number().min(0).max(100).optional(),
    description: z.string().min(1).optional(),
    constraints: z.array(z.string()).optional(),
    sourceUrl: z.string().url().optional(),
    tags: z.array(z.string()).optional(),
    relatedProblemIds: z.array(z.string()).optional(),
  }),
});

export const getNotesSchema = z.object({
  params: z.object({
    problemId: z.string().trim().min(1, 'Problem ID is required'),
  }),
});

export const saveNoteSchema = z.object({
  params: z.object({
    problemId: z.string().trim().min(1, 'Problem ID is required'),
  }),
  body: z.object({
    type: z.nativeEnum(NoteType),
    body: z.string().min(1, 'Note content cannot be empty'),
  }),
});

export const getProgressSchema = z.object({
  params: z.object({
    problemId: z.string().trim().min(1, 'Problem ID is required'),
  }),
});

export const updateProgressSchema = z.object({
  params: z.object({
    problemId: z.string().trim().min(1, 'Problem ID is required'),
  }),
  body: z.object({
    status: z.nativeEnum(ProblemStatus).optional(),
    language: z.nativeEnum(VaultLanguage).optional(),
    problemReview: z.boolean().optional(),
    logicReview: z.boolean().optional(),
    rememberingTest: z.boolean().optional(),
    notesAdded: z.boolean().optional(),
    testDraftCode: z.string().optional(),
    testDurationSeconds: z.number().int().min(0).optional(),
    testCompletedAt: z.union([z.string(), z.date()]).optional(),
  }),
});

export const saveAttemptSchema = z.object({
  params: z.object({
    problemId: z.string().trim().min(1, 'Problem ID is required'),
  }),
  body: z.object({
    code: z.string().min(1, 'Code cannot be empty'),
    language: z.nativeEnum(VaultLanguage),
    durationSeconds: z.number().int().min(0, 'Duration must be positive'),
    completedAt: z.union([z.string(), z.date()]).optional(),
  }),
});

export const saveSolutionSchema = z.object({
  params: z.object({
    problemId: z.string().trim().min(1, 'Problem ID is required'),
  }),
  body: z.object({
    sourceCode: z.string().min(1, 'Source code cannot be empty'),
    language: z.nativeEnum(CodeLanguage),
    submissionDate: z.union([z.string(), z.date()]).optional(),
    importedFromLeetcode: z.boolean().optional(),
  }),
});

export const getSolutionSchema = z.object({
  params: z.object({
    problemId: z.string().trim().min(1, 'Problem ID is required'),
  }),
});

export const importProblemSchema = z.object({
  body: z.object({
    url: z.string().url('A valid URL is required'),
    slug: z.string().trim().min(1, 'Slug is required'),
    title: z.string().trim().min(1, 'Title is required'),
    language: z.string().trim().min(1, 'Language is required'),
    code: z.string().min(1, 'Code is required'),
    notes: z.string().optional(),
    tags: z.array(z.string()).optional(),
    difficulty: z.string().trim().min(1, 'Difficulty is required'),
    status: z.nativeEnum(ImportStatus).optional(),
  }),
});
