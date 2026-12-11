import fs from 'fs/promises';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { UPLOAD_DIR, OUTPUT_DIR, env } from '../../config/environment.js';
import { isDatabaseConnected } from '../../config/database.js';
import { FileRecord } from '../../models/FileRecord.js';
import { ConversionJob } from '../../models/ConversionJob.js';

// In-memory fallback stores used only when MongoDB is not connected
const memoryFiles = new Map();
const memoryJobs = new Map();

export async function ensureStorageDirs() {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.mkdir(OUTPUT_DIR, { recursive: true });
}

export function getExpirationDate(minutes = env.FILE_RETENTION_MINUTES) {
  return new Date(Date.now() + minutes * 60 * 1000);
}

export function safeResolvePath(baseDir, filename) {
  const cleanName = path.basename(filename);
  const resolved = path.resolve(baseDir, cleanName);
  if (!resolved.startsWith(path.resolve(baseDir) + path.sep) && resolved !== path.resolve(baseDir)) {
    throw new Error('Invalid storage path');
  }
  return resolved;
}

export async function saveFileRecord({
  originalFilename,
  storageFilename,
  mimeType,
  extension,
  fileSize,
  storageLocation,
  kind = 'upload',
}) {
  const fileId = uuidv4();
  const expiresAt = getExpirationDate();

  const record = {
    fileId,
    originalFilename,
    storageFilename,
    mimeType,
    extension: extension.toLowerCase(),
    fileSize,
    storageLocation,
    kind,
    expiresAt,
    createdAt: new Date(),
  };

  if (isDatabaseConnected()) {
    const doc = await FileRecord.create(record);
    return doc.toObject();
  }

  memoryFiles.set(fileId, record);
  return record;
}

export async function getFileRecord(fileId) {
  if (!fileId || typeof fileId !== 'string') return null;
  if (isDatabaseConnected()) {
    return FileRecord.findOne({ fileId }).lean();
  }
  const rec = memoryFiles.get(fileId) || null;
  if (rec && rec.expiresAt && new Date(rec.expiresAt) < new Date()) {
    memoryFiles.delete(fileId);
    return null;
  }
  return rec;
}

export async function deleteFileRecord(fileId) {
  const rec = await getFileRecord(fileId);
  if (!rec) return;
  try {
    await fs.unlink(rec.storageLocation);
  } catch {
    // Ignore if already removed
  }
  if (isDatabaseConnected()) {
    await FileRecord.deleteOne({ fileId });
  } else {
    memoryFiles.delete(fileId);
  }
}

export async function createJobRecord(jobData) {
  const expiresAt = getExpirationDate();
  const payload = {
    ...jobData,
    expiresAt,
    createdAt: new Date(),
  };

  if (isDatabaseConnected()) {
    const doc = await ConversionJob.create(payload);
    return doc.toObject();
  }
  memoryJobs.set(payload.jobId, payload);
  return payload;
}

export async function updateJobRecord(jobId, updates) {
  if (isDatabaseConnected()) {
    return ConversionJob.findOneAndUpdate({ jobId }, { $set: updates }, { new: true }).lean();
  }
  const existing = memoryJobs.get(jobId);
  if (!existing) return null;
  const updated = { ...existing, ...updates, updatedAt: new Date() };
  memoryJobs.set(jobId, updated);
  return updated;
}

export async function getJobRecord(jobId) {
  if (!jobId || typeof jobId !== 'string') return null;
  if (isDatabaseConnected()) {
    return ConversionJob.findOne({ jobId }).lean();
  }
  const job = memoryJobs.get(jobId) || null;
  if (job && job.expiresAt && new Date(job.expiresAt) < new Date()) {
    memoryJobs.delete(jobId);
    return null;
  }
  return job;
}

export async function writeOutputBuffer(buffer, extension, originalBaseName = 'converted') {
  await ensureStorageDirs();
  const cleanExt = extension.replace(/^\./, '').toLowerCase();
  const storageFilename = `${uuidv4()}.${cleanExt}`;
  const storageLocation = safeResolvePath(OUTPUT_DIR, storageFilename);
  await fs.writeFile(storageLocation, buffer);
  const stat = await fs.stat(storageLocation);

  const safeBase = originalBaseName.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/\.[^.]+$/, '') || 'converted';
  const originalFilename = `${safeBase}.${cleanExt}`;

  const mimeMap = {
    pdf: 'application/pdf',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    txt: 'text/plain',
    html: 'text/html',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    avif: 'image/avif',
    tiff: 'image/tiff',
    gif: 'image/gif',
    svg: 'image/svg+xml',
    csv: 'text/csv',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    json: 'application/json',
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    ogg: 'audio/ogg',
    aac: 'audio/aac',
    flac: 'audio/flac',
    m4a: 'audio/mp4',
    mp4: 'video/mp4',
    webm: 'video/webm',
    mov: 'video/quicktime',
    avi: 'video/x-msvideo',
    mkv: 'video/x-matroska',
    zip: 'application/zip',
    tar: 'application/x-tar',
    gz: 'application/gzip',
  };

  return saveFileRecord({
    originalFilename,
    storageFilename,
    mimeType: mimeMap[cleanExt] || 'application/octet-stream',
    extension: cleanExt,
    fileSize: stat.size,
    storageLocation,
    kind: 'output',
  });
}

export async function getExpiredMemoryItems() {
  const now = new Date();
  const expiredFiles = [];
  for (const [id, rec] of memoryFiles.entries()) {
    if (rec.expiresAt && new Date(rec.expiresAt) < now) {
      expiredFiles.push(id);
    }
  }
  for (const [id, job] of memoryJobs.entries()) {
    if (job.expiresAt && new Date(job.expiresAt) < now) {
      memoryJobs.delete(id);
    }
  }
  return expiredFiles;
}
