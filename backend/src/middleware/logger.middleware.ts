import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger.js';

export const loggerMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    const { method, originalUrl, ip } = req;
    const { statusCode } = res;
    
    logger.info(
      `[HTTP] ${method} ${originalUrl} ${statusCode} - ${duration}ms (IP: ${ip})`
    );
  });
  
  next();
};

