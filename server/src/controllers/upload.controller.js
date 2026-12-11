import fs from 'fs/promises';
import { env } from '../config/environment.js';
import { getToolById } from '../config/tools.registry.js';
import { saveFileRecord } from '../services/storage/storage.service.js';
import { sanitizeFilename, validateUploadedFile } from '../utils/fileValidation.js';
import { sendSuccess } from '../utils/response.js';
import { AppError } from '../middleware/error.middleware.js';

export async function handleUpload(req, res, next) {
  const uploadedFiles = req.files || (req.file ? [req.file] : []);
  try {
    const { toolId } = req.body;
    if (!toolId) {
      throw new AppError('toolId is required.', 400, 'MISSING_TOOL_ID');
    }
    const tool = getToolById(toolId);
    if (!tool) {
      throw new AppError(`Unknown tool "${toolId}".`, 404, 'TOOL_NOT_FOUND');
    }
    if (!tool.available) {
      throw new AppError(`Tool "${tool.name}" is not yet available.`, 501, 'TOOL_UNAVAILABLE');
    }
    if (uploadedFiles.length === 0) {
      throw new AppError('Please select at least one file to upload.', 400, 'NO_FILES');
    }
    if (!tool.multipleFiles && uploadedFiles.length > 1) {
      throw new AppError(`Tool "${tool.name}" accepts only 1 file at a time.`, 400, 'TOO_MANY_FILES');
    }

    const records = [];
    for (const file of uploadedFiles) {
      const safeName = sanitizeFilename(file.originalname);
      const validation = await validateUploadedFile(file.path, safeName, tool.inputFormats, env.MAX_FILE_SIZE);
      if (!validation.valid) {
        // Remove all files from this failed upload batch
        await Promise.all(uploadedFiles.map((f) => fs.unlink(f.path).catch(() => {})));
        throw new AppError(validation.reason, 400, 'INVALID_FILE');
      }

      const record = await saveFileRecord({
        originalFilename: safeName,
        storageFilename: file.filename,
        mimeType: validation.detectedMime || file.mimetype,
        extension: validation.extension,
        fileSize: file.size,
        storageLocation: file.path,
        kind: 'upload',
      });

      records.push({
        fileId: record.fileId,
        originalFilename: record.originalFilename,
        extension: record.extension,
        mimeType: record.mimeType,
        fileSize: record.fileSize,
        expiresAt: record.expiresAt,
      });
    }

    return sendSuccess(res, { files: records }, 'Files uploaded and validated', 201);
  } catch (err) {
    await Promise.all(uploadedFiles.map((f) => fs.unlink(f.path).catch(() => {})));
    return next(err);
  }
}
