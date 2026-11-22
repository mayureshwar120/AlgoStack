import { PrismaClient } from '../generated/prisma/index.js';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import { env } from './env.js';

// Instantiate the PostgreSQL connection pool
const pool = new pg.Pool({ connectionString: env.DATABASE_URL });

// Create the Prisma driver adapter
const adapter = new PrismaPg(pool);

// Initialize PrismaClient with the driver adapter
export const prisma = new PrismaClient({ adapter }) as PrismaClient;

