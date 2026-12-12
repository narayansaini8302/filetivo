import { Queue } from 'bullmq';
import { getRedisConnection } from '../../config/redis.js';
import { executeConversion } from '../conversion/index.js';
import { getFileRecord, updateJobRecord } from '../storage/storage.service.js';
import { logger } from '../../utils/logger.js';

let bullQueue = null;
const MAX_LOCAL_CONCURRENCY = 3;
let activeLocalJobs = 0;
const localPending = [];

function getBullQueue() {
  const conn = getRedisConnection();
  if (!conn) return null;
  if (!bullQueue) {
    bullQueue = new Queue('filetivo-conversions', { connection: conn });
  }
  return bullQueue;
}

export async function processJobById(jobId, toolId, fileIds, options) {
  await updateJobRecord(jobId, {
    status: 'processing',
    progress: 25,
    startedAt: new Date(),
  });

  try {
    const inputFiles = [];
    for (const fileId of fileIds) {
      const rec = await getFileRecord(fileId);
      if (!rec) {
        throw new Error(`Input file "${fileId}" not found or expired.`);
      }
      inputFiles.push(rec);
    }

    await updateJobRecord(jobId, { progress: 60 });
    const outputRecord = await executeConversion(toolId, inputFiles, options);

    await updateJobRecord(jobId, {
      status: 'completed',
      progress: 100,
      completedAt: new Date(),
      outputFile: {
        fileId: outputRecord.fileId,
        originalFilename: outputRecord.originalFilename,
        mimeType: outputRecord.mimeType,
        fileSize: outputRecord.fileSize,
      },
    });
    logger.info('Conversion job completed', { jobId, toolId, outputFileId: outputRecord.fileId });
  } catch (err) {
    logger.error('Conversion job failed', { jobId, toolId, error: err.message });
    await updateJobRecord(jobId, {
      status: 'failed',
      progress: 100,
      completedAt: new Date(),
      errorCode: err.code || 'CONVERSION_FAILED',
      errorMessage: err.message || 'Conversion failed.',
    });
  }
}

function drainLocalQueue() {
  while (activeLocalJobs < MAX_LOCAL_CONCURRENCY && localPending.length > 0) {
    const task = localPending.shift();
    activeLocalJobs += 1;
    processJobById(task.jobId, task.toolId, task.fileIds, task.options).finally(() => {
      activeLocalJobs -= 1;
      drainLocalQueue();
    });
  }
}

export async function enqueueConversionJob({ jobId, toolId, fileIds, options }) {
  const queue = getBullQueue();
  if (queue) {
    await queue.add('convert', { jobId, toolId, fileIds, options }, { removeOnComplete: true, removeOnFail: 100 });
    return { mode: 'bullmq' };
  }

  localPending.push({ jobId, toolId, fileIds, options });
  setImmediate(drainLocalQueue);
  return { mode: 'in-process' };
}
