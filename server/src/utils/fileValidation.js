import fs from 'fs/promises';
import path from 'path';
import { fileTypeFromBuffer } from 'file-type';

const TEXT_EXTENSIONS = new Set(['txt', 'csv', 'json', 'html', 'htm', 'svg', 'rtf', 'md']);

// Map detected magic-byte extensions to acceptable aliases
const EXT_ALIASES = {
  jpg: ['jpg', 'jpeg'],
  jpeg: ['jpg', 'jpeg'],
  tif: ['tif', 'tiff'],
  tiff: ['tif', 'tiff'],
  htm: ['html', 'htm'],
  html: ['html', 'htm'],
  docx: ['docx', 'zip'], // OOXML files are ZIP containers
  xlsx: ['xlsx', 'zip'],
  pptx: ['pptx', 'zip'],
  mp4: ['mp4', 'm4a', 'mov'],
  mov: ['mov', 'mp4'],
  m4a: ['m4a', 'mp4'],
  webm: ['webm', 'mkv'],
  mkv: ['mkv', 'webm'],
};

function isLikelyText(buffer) {
  const sample = buffer.subarray(0, Math.min(buffer.length, 4096));
  for (let i = 0; i < sample.length; i += 1) {
    const byte = sample[i];
    if (byte === 0) return false; // Null byte indicates binary
  }
  return true;
}

export function sanitizeFilename(name) {
  const base = path.basename(name || 'file');
  return base.replace(/[^a-zA-Z0-9._-\s]/g, '_').slice(0, 180) || 'file';
}

export async function validateUploadedFile(filePath, originalName, allowedExtensions = [], maxBytes = 50 * 1024 * 1024) {
  const stat = await fs.stat(filePath);
  if (stat.size === 0) {
    return { valid: false, reason: 'Uploaded file is empty.' };
  }
  if (stat.size > maxBytes) {
    return { valid: false, reason: `File exceeds maximum allowed size of ${Math.round(maxBytes / (1024 * 1024))} MB.` };
  }

  const ext = path.extname(originalName).replace(/^\./, '').toLowerCase();
  if (!ext) {
    return { valid: false, reason: 'File must have a valid extension.' };
  }

  if (allowedExtensions.length > 0 && !allowedExtensions.includes(ext)) {
    return {
      valid: false,
      reason: `Unsupported file extension ".${ext}". Allowed: ${allowedExtensions.map((e) => `.${e}`).join(', ')}.`,
    };
  }

  // Read header bytes for signature inspection
  const handle = await fs.open(filePath, 'r');
  let header;
  try {
    const buf = Buffer.alloc(Math.min(8192, stat.size));
    await handle.read(buf, 0, buf.length, 0);
    header = buf;
  } finally {
    await handle.close();
  }

  if (TEXT_EXTENSIONS.has(ext)) {
    if (!isLikelyText(header)) {
      return { valid: false, reason: `File content does not match text-based format ".${ext}".` };
    }
    if (ext === 'svg') {
      const fullSvg = await fs.readFile(filePath, 'utf8');
      const lower = fullSvg.toLowerCase();
      if (!lower.includes('<svg')) {
        return { valid: false, reason: 'Invalid SVG file: missing <svg> root element.' };
      }
      if (/<script[\s>]|javascript:|on\w+\s*=|<foreignobject/i.test(fullSvg)) {
        return { valid: false, reason: 'SVG file contains disallowed active script or event handler content.' };
      }
    }
    if (ext === 'json') {
      const full = await fs.readFile(filePath, 'utf8');
      try {
        JSON.parse(full);
      } catch {
        return { valid: false, reason: 'Invalid JSON file: syntax error.' };
      }
    }
    return { valid: true, extension: ext, detectedMime: `text/${ext === 'svg' ? 'svg+xml' : ext}` };
  }

  const detected = await fileTypeFromBuffer(header);
  if (!detected) {
    // Allow MP3/WAV/AVI/FLAC/OGG/PDF if magic check is inconclusive only when header matches known prefixes, otherwise reject
    if (ext === 'pdf' && header.subarray(0, 5).toString('ascii') === '%PDF-') {
      return { valid: true, extension: 'pdf', detectedMime: 'application/pdf' };
    }
    return { valid: false, reason: `Could not verify file signature for ".${ext}". File may be corrupted or spoofed.` };
  }

  const detectedExt = detected.ext.toLowerCase();
  const acceptable = EXT_ALIASES[ext] || [ext];

  if (!acceptable.includes(detectedExt)) {
    return {
      valid: false,
      reason: `File signature mismatch: extension is ".${ext}" but file content is "${detectedExt}".`,
    };
  }

  return { valid: true, extension: ext, detectedMime: detected.mime };
}
