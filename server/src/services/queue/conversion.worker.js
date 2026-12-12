import { Worker } from 'bullmq';
import { getRedisConnection } from '../../config/redis.js';
import { connectDatabase } from '../../config/database.js';
import { processJobById } from './conversion.queue.js';
import { logger } from '../../utils/logger.js';

async function startWorker() {
  await connectDatabase();
  const connection = getRedisConnection();
  if (!connection) {
    logger.error('REDIS_URL is required to run the standalone conversion worker.');
    process.exit(1);
  }

  const worker = new Worker(
    'filetivo-conversions',
    async (job) => {
      const { jobId, toolId, fileIds, options } = job.data;
      await processJobById(jobId, toolId, fileIds, options);
    },
    { connection, concurrency: 4 }
  );

  worker.on('completed', (job) => {
    logger.info('Worker completed job', { bullJobId: job.id });
  });

  worker.on('failed', (job, err) => {
    logger.error('Worker job failed', { bullJobId: job?.id, error: err.message });
  });

  logger.info('Filetivo conversion worker started');
}

startWorker().catch((err) => {
  logger.error('Failed to start worker', { error: err.message });
  process.exit(1);
});
