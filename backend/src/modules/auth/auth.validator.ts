import { z } from 'zod';

export const registerSchema = z.object({
  body: z.object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters long')
      .max(100, 'Name cannot exceed 100 characters'),
    email: z
      .string()
      .trim()
      .email('Invalid email address')
      .toLowerCase(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters long')
      .max(100, 'Password cannot exceed 100 characters'),
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});

export const loginSchema = z.object({
  body: z.object({
    email: z
      .string()
      .trim()
      .email('Invalid email address')
      .toLowerCase(),
    password: z
      .string()
      .min(1, 'Password is required'),
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});

export const refreshSchema = z.object({
  body: z
    .object({
      refreshToken: z.string().optional(),
    })
    .optional(),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});

export const googleAuthSchema = z.object({
  body: z.object({
    idToken: z
      .string()
      .trim()
      .min(1, 'Google ID token is required'),
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});

export const extensionExchangeSchema = z.object({
  body: z.object({
    code: z
      .string()
      .trim()
      .min(1, 'Extension connection code is required'),
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});

