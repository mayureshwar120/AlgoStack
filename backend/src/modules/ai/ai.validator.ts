import { z } from 'zod';

export const testAiSchema = z.object({
  body: z.object({
    prompt: z.string().trim().optional(),
    problem: z.string().trim().optional(),
    language: z.string().trim().optional(),
    sourceCode: z.string().trim().optional(),
  }).refine(
    (data) => !!(data.prompt || (data.problem && data.language && data.sourceCode !== undefined)),
    {
      message: 'Either prompt or (problem, language, sourceCode) must be provided',
    }
  ),
});

export const recommendTutorialSchema = z.object({
  body: z.object({
    title: z.string().trim(),
    difficulty: z.string().trim(),
    tags: z.array(z.string().trim()).default([]),
    language: z.string().trim().optional(),
  }),
});

