import fs from 'fs/promises';
import path from 'path';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegStatic from 'ffmpeg-static';
import { v4 as uuidv4 } from 'uuid';
import { OUTPUT_DIR } from '../../config/environment.js';
import { writeOutputBuffer } from '../storage/storage.service.js';
import { AppError } from '../../middleware/error.middleware.js';

if (ffmpegStatic) {
  ffmpeg.setFfmpegPath(ffmpegStatic);
}

function runFfmpegVideo(inputPath, outExt, configureFn) {
  const tempOut = path.join(OUTPUT_DIR, `tmp-${uuidv4()}.${outExt}`);
  return new Promise((resolve, reject) => {
    const cmd = ffmpeg(inputPath);
    configureFn(cmd);
    cmd
      .on('end', async () => {
        try {
          const buf = await fs.readFile(tempOut);
          await fs.unlink(tempOut).catch(() => {});
          resolve(buf);
        } catch (err) {
          reject(err);
        }
      })
      .on('error', async (err) => {
        await fs.unlink(tempOut).catch(() => {});
        reject(new AppError(`Video processing failed: ${err.message}`, 422, 'VIDEO_CONVERSION_FAILED'));
      })
      .save(tempOut);
  });
}

export async function processVideoTool(toolId, inputFiles, options = {}) {
  const primary = inputFiles[0];
  const baseName = path.basename(primary.originalFilename, path.extname(primary.originalFilename));

  switch (toolId) {
    case 'mp4-to-webm': {
      const buf = await runFfmpegVideo(primary.storageLocation, 'webm', (cmd) => {
        cmd
          .videoCodec('libvpx')
          .audioCodec('libvorbis')
          .audioBitrate('256k')
          .outputOptions(['-crf 10', '-b:v 0', '-deadline good', '-cpu-used 2']);
      });
      return writeOutputBuffer(buf, 'webm', baseName);
    }

    case 'webm-to-mp4': {
      const buf = await runFfmpegVideo(primary.storageLocation, 'mp4', (cmd) => {
        cmd
          .videoCodec('libx264')
          .audioCodec('aac')
          .audioBitrate('256k')
          .outputOptions(['-crf 18', '-preset medium', '-movflags +faststart']);
      });
      return writeOutputBuffer(buf, 'mp4', baseName);
    }

    case 'video-to-mp3': {
      const bitrate = options.bitrate || '320k';
      const buf = await runFfmpegVideo(primary.storageLocation, 'mp3', (cmd) => {
        cmd.noVideo().audioCodec('libmp3lame').audioBitrate(bitrate);
      });
      return writeOutputBuffer(buf, 'mp3', baseName);
    }

    case 'video-compressor': {
      const crf = Math.min(36, Math.max(18, parseInt(options.crf || '28', 10) || 28));
      const buf = await runFfmpegVideo(primary.storageLocation, 'mp4', (cmd) => {
        cmd.videoCodec('libx264').audioCodec('aac').outputOptions([`-crf ${crf}`, '-preset veryfast', '-movflags +faststart']);
      });
      return writeOutputBuffer(buf, 'mp4', `${baseName}-compressed`);
    }

    case 'video-resizer': {
      const width = Math.min(1920, Math.max(240, parseInt(options.width || '1280', 10) || 1280));
      const buf = await runFfmpegVideo(primary.storageLocation, 'mp4', (cmd) => {
        cmd
          .videoCodec('libx264')
          .audioCodec('aac')
          .audioBitrate('256k')
          .outputOptions([`-vf scale=${width}:-2:flags=lanczos`, '-crf 18', '-preset medium']);
      });
      return writeOutputBuffer(buf, 'mp4', `${baseName}-${width}w`);
    }

    case 'video-trimmer': {
      const startTime = Math.max(0, parseFloat(options.startTime || '0') || 0);
      const duration = Math.max(1, parseFloat(options.duration || '15') || 15);
      const buf = await runFfmpegVideo(primary.storageLocation, 'mp4', (cmd) => {
        cmd
          .setStartTime(startTime)
          .setDuration(duration)
          .videoCodec('libx264')
          .audioCodec('aac')
          .audioBitrate('256k')
          .outputOptions(['-crf 18', '-preset medium']);
      });
      return writeOutputBuffer(buf, 'mp4', `${baseName}-trimmed`);
    }

    case 'video-converter': {
      const format = (options.format || 'mp4').toLowerCase();
      const allowed = ['mp4', 'webm', 'mov', 'mkv'];
      if (!allowed.includes(format)) {
        throw new AppError(`Unsupported video format "${format}".`, 400, 'INVALID_FORMAT');
      }
      const buf = await runFfmpegVideo(primary.storageLocation, format, (cmd) => {
        if (primary.extension.toLowerCase() === format) {
          cmd.videoCodec('copy').audioCodec('copy');
        } else if (format === 'webm') {
          cmd
            .videoCodec('libvpx')
            .audioCodec('libvorbis')
            .audioBitrate('256k')
            .outputOptions(['-crf 10', '-b:v 0', '-deadline good', '-cpu-used 2']);
        } else {
          cmd
            .videoCodec('libx264')
            .audioCodec('aac')
            .audioBitrate('256k')
            .outputOptions(['-crf 18', '-preset medium']);
        }
      });
      return writeOutputBuffer(buf, format, baseName);
    }

    default:
      throw new AppError(`Video tool "${toolId}" is not supported.`, 400, 'UNSUPPORTED_TOOL');
  }
}
