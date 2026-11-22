import { z } from 'zod';

export const runExecutionSchema = z.object({
  body: z.object({
    language: z.union([
      z.literal('cpp'),
      z.literal('python'),
      z.literal('java'),
      z.literal('c')
    ], {
      message: 'Unsupported programming language. Supported languages are: c, cpp, python, java.'
    }),
    code: z.string().min(1, 'Source code cannot be empty.'),
    input: z.string().optional(),
    problemId: z.string().optional(),
  }),
});

