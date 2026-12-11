import fs from 'fs/promises';
import path from 'path';
import { UPLOAD_DIR, OUTPUT_DIR, env } from '../config/environment.js';
import { logger } from './logger.js';
import { deleteFileRecord, getExpiredMemoryItems } from '../services/storage/storage.service.js';

async function cleanDirectory(dirPath, maxAgeMs) {
  try {
    const entries = await fs.readdir(dirPath, { withFileTypes: true });
    const now = Date.now();
    let removed = 0;
    for (const entry of entries) {
      if (!entry.isFile()) continue;
      const fullPath = path.join(dirPath, entry.name);
      try {
        const stat = await fs.stat(fullPath);
        if (now - stat.mtimeMs > maxAgeMs) {
          await fs.unlink(fullPath);
          removed += 1;
        }
      } catch {
        // Ignore race condition if file already deleted
      }
    }
    return removed;
  } catch {
    return 0;
  }
}

export async function runCleanupCycle() {
  const maxAgeMs = env.FILE_RETENTION_MINUTES * 60 * 1000;
  const expiredIds = await getExpiredMemoryItems();
  for (const id of expiredIds) {
    await deleteFileRecord(id);
  }
  const removedUploads = await cleanDirectory(UPLOAD_DIR, maxAgeMs);
  const removedOutputs = await cleanDirectory(OUTPUT_DIR, maxAgeMs);
  if (removedUploads + removedOutputs > 0) {
    logger.info('Temporary file cleanup completed', { removedUploads, removedOutputs });
  }
}

let cleanupInterval = null;

export function startCleanupScheduler() {
  if (cleanupInterval) return;
  // Run every 5 minutes
  cleanupInterval = setInterval(() => {
    runCleanupCycle().catch((err) => {
      logger.error('Cleanup cycle failed', { error: err.message });
    });
  }, 5 * 60 * 1000);
  if (cleanupInterval.unref) cleanupInterval.unref();
}

export function stopCleanupScheduler() {
  if (cleanupInterval) {
    clearInterval(cleanupInterval);
    cleanupInterval = null;
  }
}
