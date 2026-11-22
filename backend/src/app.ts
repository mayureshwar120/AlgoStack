import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { env } from './utils/env.js';
import { loggerMiddleware } from './middleware/logger.middleware.js';
import { errorMiddleware } from './middleware/error.middleware.js';
import { healthRouter } from './routes/health.routes.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { executionRouter } from './modules/execution/execution.routes.js';
import { problemsRouter } from './modules/problems/problems.routes.js';
import { aiRouter } from './modules/ai/ai.routes.js';
import { recommendationsRouter } from './modules/recommendations/recommendations.routes.js';
import { learningRouter } from './modules/learning/learning.routes.js';
import { flashcardsRouter } from './modules/flashcards/flashcards.routes.js';
import { accountRouter } from './modules/account/account.routes.js';
import { NotFoundError } from './utils/errors.js';

export const app = express();

// 1. Core Security & Performance Optimizations
app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow server-to-server, curl, or requests with no origin
      if (!origin) return callback(null, true);

      // Allow configured web client URLs
      if (
        origin === env.CLIENT_URL ||
        origin.startsWith('http://localhost:') ||
        origin.startsWith('http://127.0.0.1:')
      ) {
        return callback(null, true);
      }

      // Allow Chrome/Edge extensions
      if (origin.startsWith('chrome-extension://') || origin.startsWith('moz-extension://')) {
        return callback(null, true);
      }

      return callback(null, false);
    },
    credentials: true,
  })
);
app.use(compression());
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 2. Custom Request Logger Interceptor
app.use(loggerMiddleware);

// 3. Mount Presentation Endpoint Routers
app.use('/', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/execution', executionRouter);
app.use('/api/problems', problemsRouter);
app.use('/api/ai', aiRouter);
app.use('/api/recommendations', recommendationsRouter);
app.use('/api/learning', learningRouter);
app.use('/api/flashcards', flashcardsRouter);
app.use('/api/account', accountRouter);

// 4. Default Fallback 404 Handler
app.use((req, res, next) => {
  next(new NotFoundError(`Requested path ${req.originalUrl} not found`));
});

// 5. Centralized Error Mapping Middleware
app.use(errorMiddleware);


