import { v4 as uuidv4 } from 'uuid';
import { getToolById } from '../config/tools.registry.js';
import { createJobRecord, getFileRecord, getJobRecord } from '../services/storage/storage.service.js';
import { enqueueConversionJob } from '../services/queue/conversion.queue.js';
import { sendSuccess } from '../utils/response.js';
import { AppError } from '../middleware/error.middleware.js';

export async function createConversionJob(req, res, next) {
  try {
    const { toolId, fileIds, options } = req.validatedBody;
    const tool = getToolById(toolId);
    if (!tool) {
      throw new AppError(`Unknown tool "${toolId}".`, 404, 'TOOL_NOT_FOUND');
    }
    if (!tool.available) {
      throw new AppError(`Tool "${tool.name}" is not yet available.`, 501, 'TOOL_UNAVAILABLE');
    }
    if (!tool.multipleFiles && fileIds.length > 1) {
      throw new AppError(`Tool "${tool.name}" supports only 1 file.`, 400, 'TOO_MANY_FILES');
    }

    const inputMeta = [];
    for (const fileId of fileIds) {
      const rec = await getFileRecord(fileId);
      if (!rec) {
        throw new AppError(`File "${fileId}" not found or expired. Please re-upload.`, 404, 'FILE_NOT_FOUND');
      }
      inputMeta.push({
        fileId: rec.fileId,
        originalFilename: rec.originalFilename,
        mimeType: rec.mimeType,
        fileSize: rec.fileSize,
      });
    }

    const jobId = uuidv4();
    const job = await createJobRecord({
      jobId,
      userId: req.user?.sub || null,
      toolId,
      inputFiles: inputMeta,
      options: options || {},
      status: 'queued',
      progress: 10,
    });

    await enqueueConversionJob({ jobId, toolId, fileIds, options: options || {} });

    return sendSuccess(
      res,
      {
        job: {
          jobId: job.jobId,
          toolId: job.toolId,
          status: job.status,
          progress: job.progress,
          createdAt: job.createdAt,
        },
      },
      'Conversion job queued',
      202
    );
  } catch (err) {
    return next(err);
  }
}

export async function getConversionStatus(req, res, next) {
  try {
    const job = await getJobRecord(req.params.jobId);
    if (!job) {
      return next(new AppError('Conversion job not found or expired.', 404, 'JOB_NOT_FOUND'));
    }

    return sendSuccess(res, {
      job: {
        jobId: job.jobId,
        toolId: job.toolId,
        status: job.status,
        progress: job.progress,
        inputFiles: job.inputFiles,
        outputFile: job.outputFile,
        errorCode: job.errorCode,
        errorMessage: job.errorMessage,
        startedAt: job.startedAt,
        completedAt: job.completedAt,
        expiresAt: job.expiresAt,
      },
    });
  } catch (err) {
    return next(err);
  }
}
