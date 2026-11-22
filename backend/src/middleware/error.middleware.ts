import { Request, Response, NextFunction, ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { logger } from '../utils/logger.js';
import { AppError } from '../utils/errors.js';

export const errorMiddleware: ErrorRequestHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): any => {
  // Log the complete error stack trace
  logger.error(err);

  // 1. Zod Validation Error Mapping
  if (err instanceof ZodError) {
    const details = err.issues.map((e) => ({
      field: e.path.join('.'),
      issue: e.message,
    }));
    return res.status(400).json({
      message: 'Input validation failed.',
      code: 'VALIDATION_ERROR',
      details,
    });
  }

  // 2. Prisma Client Known Request Errors mapping
  if (err.code && typeof err.code === 'string' && err.code.startsWith('P')) {
    // Unique constraint violation (e.g. duplicate email/slug)
    if (err.code === 'P2002') {
      const targetFields = (err.meta?.target as string[]) || [];
      return res.status(409).json({
        message: `Conflict occurred on field(s): ${targetFields.join(', ')}.`,
        code: 'CONFLICT',
      });
    }

    // Record not found during updates/deletes
    if (err.code === 'P2025') {
      return res.status(404).json({
        message: (err.meta?.cause as string) || 'Target database record not found.',
        code: 'NOT_FOUND',
      });
    }
  }

  // 3. Custom Operational Application Errors (AppError)
  if (err instanceof AppError) {
    const errorCode = err.statusCode === 400 ? 'BAD_REQUEST'
      : err.statusCode === 401 ? 'UNAUTHORIZED'
      : err.statusCode === 403 ? 'FORBIDDEN'
      : err.statusCode === 404 ? 'NOT_FOUND'
      : err.statusCode === 409 ? 'CONFLICT'
      : 'ERROR';

    return res.status(err.statusCode).json({
      message: err.message,
      code: errorCode,
    });
  }

  // 4. Default Catch-All for Unhandled Internal Failures (500)
  const isProduction = process.env.NODE_ENV === 'production';
  return res.status(500).json({
    message: isProduction ? 'An unexpected server error occurred.' : err.message || 'Internal Server Error',
    code: 'INTERNAL_SERVER_ERROR',
  });
};

