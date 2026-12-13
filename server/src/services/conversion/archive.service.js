import fs from 'fs/promises';
import path from 'path';
import AdmZip from 'adm-zip';
import archiver from 'archiver';
import * as tar from 'tar';
import { v4 as uuidv4 } from 'uuid';
import { OUTPUT_DIR } from '../../config/environment.js';
import { writeOutputBuffer } from '../storage/storage.service.js';
import { AppError } from '../../middleware/error.middleware.js';

function archiveEntries(entries, format = 'zip', level = 6) {
  return new Promise((resolve, reject) => {
    const archive = archiver(format, format === 'zip' ? { zlib: { level } } : {});
    const chunks = [];
    archive.on('data', (c) => chunks.push(c));
    archive.on('end', () => resolve(Buffer.concat(chunks)));
    archive.on('error', reject);
    for (const entry of entries) {
      archive.append(entry.buffer, { name: entry.name });
    }
    archive.finalize();
  });
}

const MAX_ARCHIVE_ENTRIES = 200;
const MAX_UNCOMPRESSED_BYTES = 150 * 1024 * 1024; // 150 MB zip-bomb guard

function validateZipEntries(zip) {
  const entries = zip.getEntries().filter((e) => !e.isDirectory);
  if (entries.length === 0) {
    throw new AppError('ZIP archive is empty.', 400, 'EMPTY_ARCHIVE');
  }
  if (entries.length > MAX_ARCHIVE_ENTRIES) {
    throw new AppError(`ZIP archive exceeds maximum entry limit of ${MAX_ARCHIVE_ENTRIES} files.`, 400, 'ARCHIVE_TOO_MANY_ENTRIES');
  }
  let totalSize = 0;
  for (const e of entries) {
    getSafeArchiveEntryName(e.entryName);
    totalSize += e.header?.size || 0;
    if (totalSize > MAX_UNCOMPRESSED_BYTES) {
      throw new AppError('ZIP archive uncompressed size exceeds 150 MB safety limit.', 400, 'ARCHIVE_TOO_LARGE');
    }
  }
  return entries;
}

function getSafeArchiveEntryName(entryName) {
  const normalized = entryName.replace(/\\/g, '/');
  const segments = normalized.split('/');
  if (normalized.startsWith('/') || /^[a-zA-Z]:/.test(normalized) || segments.includes('..')) {
    throw new AppError('ZIP archive contains unsafe path traversal entries.', 400, 'UNSAFE_ARCHIVE_PATH');
  }
  const safeName = path.posix.normalize(normalized);
  if (!safeName || safeName === '.' || safeName.startsWith('../')) {
    throw new AppError('ZIP archive contains unsafe path traversal entries.', 400, 'UNSAFE_ARCHIVE_PATH');
  }
  return safeName;
}

export async function processArchiveTool(toolId, inputFiles) {
  const primary = inputFiles[0];
  const baseName = path.basename(primary.originalFilename, path.extname(primary.originalFilename));

  switch (toolId) {
    case 'create-zip': {
      const entries = [];
      for (const file of inputFiles) {
        const buf = await fs.readFile(file.storageLocation);
        entries.push({ name: file.originalFilename, buffer: buf });
      }
      const zipBuf = await archiveEntries(entries, 'zip', 6);
      return writeOutputBuffer(zipBuf, 'zip', inputFiles.length > 1 ? 'filetivo-bundle' : baseName);
    }

    case 'zip-extractor': {
      const zip = new AdmZip(primary.storageLocation);
      const zipEntries = validateZipEntries(zip);
      if (zipEntries.length === 1) {
        const single = zipEntries[0];
        const ext = path.extname(single.entryName).replace(/^\./, '') || 'bin';
        return writeOutputBuffer(single.getData(), ext, path.basename(single.entryName));
      }
      // Repackage safe relative paths without flattening folder structure.
      const safeEntries = zipEntries.map((e) => ({
        name: getSafeArchiveEntryName(e.entryName),
        buffer: e.getData(),
      }));
      const cleanZip = await archiveEntries(safeEntries, 'zip', 6);
      return writeOutputBuffer(cleanZip, 'zip', `${baseName}-extracted`);
    }

    case 'zip-to-tar': {
      const zip = new AdmZip(primary.storageLocation);
      const zipEntries = validateZipEntries(zip);
      const tmpDir = path.join(OUTPUT_DIR, `tar-tmp-${uuidv4()}`);
      await fs.mkdir(tmpDir, { recursive: true });
      const tarOut = path.join(OUTPUT_DIR, `tar-out-${uuidv4()}.tar`);
      try {
        const fileNames = [];
        for (const e of zipEntries) {
          const safeName = getSafeArchiveEntryName(e.entryName);
          const outputPath = path.resolve(tmpDir, ...safeName.split('/'));
          await fs.mkdir(path.dirname(outputPath), { recursive: true });
          await fs.writeFile(outputPath, e.getData());
          fileNames.push(safeName);
        }
        await tar.create({ cwd: tmpDir, file: tarOut }, fileNames);
        const tarBuf = await fs.readFile(tarOut);
        return writeOutputBuffer(tarBuf, 'tar', baseName);
      } finally {
        await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
        await fs.unlink(tarOut).catch(() => {});
      }
    }

    case 'archive-compressor': {
      const zip = new AdmZip(primary.storageLocation);
      const zipEntries = validateZipEntries(zip);
      const safeEntries = zipEntries.map((e) => ({
        name: path.basename(e.entryName),
        buffer: e.getData(),
      }));
      const compressed = await archiveEntries(safeEntries, 'zip', 9);
      return writeOutputBuffer(compressed, 'zip', `${baseName}-compressed`);
    }

    default:
      throw new AppError(`Archive tool "${toolId}" is not supported.`, 400, 'UNSUPPORTED_TOOL');
  }
}
