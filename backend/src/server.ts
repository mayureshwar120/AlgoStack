import { app } from './app.js';
import { env } from './utils/env.js';
import { logger } from './utils/logger.js';
import { prisma } from './utils/prisma.js';

const startServer = async () => {
  try {
    logger.info('Connecting to PostgreSQL database via Prisma...');
    // Attempt database link initialization
    await prisma.$connect();
    logger.info('Database connection established successfully.');
  } catch (error) {
    logger.error(error as Error, '❌ Failed to connect to database on bootstrap');
  }

  app.listen(env.PORT, () => {
    logger.info(`🚀 AlgoStack API Server running in [${env.NODE_ENV}] mode on http://localhost:${env.PORT}`);
  });
};

startServer().catch((error) => {
  logger.error(error as Error, 'Fatal crash during bootstrapper launch');
  process.exit(1);
});

