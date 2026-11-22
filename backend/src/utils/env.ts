import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().default(4000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string().url('DATABASE_URL must be a valid connection URL'),
  DIRECT_URL: z.string().url('DIRECT_URL must be a valid connection URL').optional(),
  CLIENT_URL: z.string().url('CLIENT_URL must be a valid connection URL').default('http://localhost:5173'),
  JWT_SECRET: z.string().default('algo_stack_default_jwt_fallback_secret_32_characters_long'),
  JWT_ACCESS_SECRET: z.string().default('algo_stack_default_access_fallback_secret_32_characters_long'),
  JWT_REFRESH_SECRET: z.string().default('algo_stack_default_refresh_fallback_secret_32_characters_long'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  BCRYPT_SALT_ROUNDS: z.coerce.number().default(10),
  GITHUB_CLIENT_ID: z.string().optional().default(''),
  GITHUB_CLIENT_SECRET: z.string().optional().default(''),
  GOOGLE_CLIENT_ID: z.string().optional().default(''),
  GOOGLE_CLIENT_SECRET: z.string().optional().default(''),
  PISTON_API_URL: z.string().url('PISTON_API_URL must be a valid URL').default('https://emkc.org/api/v2/piston'),
  GEMINI_API_KEY: z.string().min(1, 'GEMINI_API_KEY is required'),
  GROK_API_KEY: z.string().optional().default(''),
});

const _env = envSchema.safeParse(process.env);

if (!_env.success) {
  console.error('❌ Invalid environment configuration:', _env.error.format());
  process.exit(1);
}

export const env = _env.data;

