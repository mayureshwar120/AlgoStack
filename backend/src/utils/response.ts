import { Response } from 'express';

export const sendSuccess = <T>(res: Response, data: T, statusCode: number = 200, message?: string) => {
  return res.status(statusCode).json({
    success: true,
    ...(message ? { message } : {}),
    data,
  });
};


