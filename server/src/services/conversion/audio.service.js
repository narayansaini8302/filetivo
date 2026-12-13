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

function runFfmpegAudio(inputPath, outExt, configureFn) {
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
        reject(new AppError(`Audio processing failed: ${err.message}`, 422, 'AUDIO_CONVERSION_FAILED'));
      })
      .save(tempOut);
  });
}

export async function processAudioTool(toolId, inputFiles, options = {}) {
  const primary = inputFiles[0];
  const baseName = path.basename(primary.originalFilename, path.extname(primary.originalFilename));
  const bitrate = options.bitrate || '320k';

  switch (toolId) {
    case 'mp3-to-wav': {
      const buf = await runFfmpegAudio(primary.storageLocation, 'wav', (cmd) => {
        cmd.noVideo().audioCodec('pcm_s16le');
      });
      return writeOutputBuffer(buf, 'wav', baseName);
    }

    case 'wav-to-mp3':
    case 'mp4-to-mp3': {
      const buf = await runFfmpegAudio(primary.storageLocation, 'mp3', (cmd) => {
        cmd.noVideo().audioCodec('libmp3lame').audioBitrate(bitrate);
      });
      return writeOutputBuffer(buf, 'mp3', baseName);
    }

    case 'audio-compressor': {
      const targetBitrate = options.bitrate || '96k';
      const buf = await runFfmpegAudio(primary.storageLocation, 'mp3', (cmd) => {
        cmd.noVideo().audioCodec('libmp3lame').audioBitrate(targetBitrate);
      });
      return writeOutputBuffer(buf, 'mp3', `${baseName}-compressed`);
    }

    case 'audio-converter': {
      const format = (options.format || 'mp3').toLowerCase();
      const allowed = ['mp3', 'wav', 'ogg', 'aac', 'flac'];
      if (!allowed.includes(format)) {
        throw new AppError(`Unsupported audio format "${format}".`, 400, 'INVALID_FORMAT');
      }
      const sourceFormat = primary.extension.toLowerCase();
      const buf = await runFfmpegAudio(primary.storageLocation, format, (cmd) => {
        cmd.noVideo();
        if (sourceFormat === format) {
          cmd.audioCodec('copy');
        } else if (format === 'mp3') {
          cmd.audioCodec('libmp3lame').audioBitrate(bitrate);
        } else if (format === 'ogg') {
          cmd.audioCodec('libvorbis').audioBitrate('256k');
        } else if (format === 'aac') {
          cmd.audioCodec('aac').audioBitrate('256k');
        } else if (format === 'flac') {
          cmd.audioCodec('flac');
        }
      });
      return writeOutputBuffer(buf, format, baseName);
    }

    case 'audio-trimmer': {
      const startTime = Math.max(0, parseFloat(options.startTime || '0') || 0);
      const duration = Math.max(1, parseFloat(options.duration || '30') || 30);
      const buf = await runFfmpegAudio(primary.storageLocation, 'mp3', (cmd) => {
        cmd.noVideo().setStartTime(startTime).setDuration(duration).audioCodec('libmp3lame').audioBitrate('192k');
      });
      return writeOutputBuffer(buf, 'mp3', `${baseName}-trimmed`);
    }

    default:
      throw new AppError(`Audio tool "${toolId}" is not supported.`, 400, 'UNSUPPORTED_TOOL');
  }
}
