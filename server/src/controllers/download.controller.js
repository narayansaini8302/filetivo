import fs from 'fs';
import { getFileRecord } from '../services/storage/storage.service.js';
import { AppError } from '../middleware/error.middleware.js';

export async function downloadFile(req, res, next) {
  try {
    const rec = await getFileRecord(req.params.fileId);
    if (!rec) {
      return next(new AppError('File not found or expired.', 404, 'FILE_NOT_FOUND'));
    }

    if (!fs.existsSync(rec.storageLocation)) {
      return next(new AppError('File is no longer available on storage.', 410, 'FILE_GONE'));
    }

    const stat = fs.statSync(rec.storageLocation);
    res.setHeader('Content-Type', rec.mimeType || 'application/octet-stream');
    res.setHeader('Content-Length', stat.size);
    res.setHeader('Content-Disposition', `attachment; filename="${rec.originalFilename}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');

    const stream = fs.createReadStream(rec.storageLocation);
    stream.on('error', (err) => next(err));
    return stream.pipe(res);
  } catch (err) {
    return next(err);
  }
}
