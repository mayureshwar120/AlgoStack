import { Request, Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';
import { asyncHandler } from '../middleware/async.middleware.js';

export const getHealth = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  let dbStatus = 'disconnected';
  try {
    // Validate PostgreSQL connection connectivity using a cheap query
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = 'connected';
  } catch (error) {
    dbStatus = 'disconnected';
  }

  res.status(200).json({
    success: true,
    message: 'AlgoStack Backend Running',
    database: dbStatus,
  });
});

