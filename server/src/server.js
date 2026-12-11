import app from './app.js';
import { env } from './config/environment.js';
import { connectDatabase } from './config/database.js';
import { ensureStorageDirs } from './services/storage/storage.service.js';
import { startCleanupScheduler } from './utils/fileCleanup.js';
import { logger } from './utils/logger.js';

async function bootstrap() {
  await ensureStorageDirs();
  await connectDatabase();
  startCleanupScheduler();

  app.listen(env.PORT, () => {
    logger.info(`Filetive API server listening on port ${env.PORT} (${env.NODE_ENV})`);
  });
}

bootstrap().catch((err) => {
  logger.error('Failed to bootstrap server', { error: err.message });
  process.exit(1);
});
