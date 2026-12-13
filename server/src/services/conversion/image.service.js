import fs from 'fs/promises';
import path from 'path';
import sharp from 'sharp';
import { PDFDocument } from 'pdf-lib';
import { writeOutputBuffer } from '../storage/storage.service.js';
import { AppError } from '../../middleware/error.middleware.js';

export async function processImageTool(toolId, inputFiles, options = {}) {
  const primary = inputFiles[0];
  const baseName = path.basename(primary.originalFilename, path.extname(primary.originalFilename));

  if (toolId === 'image-to-pdf') {
    const pdfDoc = await PDFDocument.create();
    for (const file of inputFiles) {
      const raw = await fs.readFile(file.storageLocation);
      const pngBuf = await sharp(raw).png().toBuffer();
      const embedded = await pdfDoc.embedPng(pngBuf);
      const page = pdfDoc.addPage([embedded.width, embedded.height]);
      page.drawImage(embedded, { x: 0, y: 0, width: embedded.width, height: embedded.height });
    }
    const outBytes = await pdfDoc.save();
    return writeOutputBuffer(Buffer.from(outBytes), 'pdf', baseName);
  }

  const raw = await fs.readFile(primary.storageLocation);
  const defaultQuality = toolId === 'image-compressor' ? 85 : 100;
  const quality = Math.min(100, Math.max(10, parseInt(options.quality || String(defaultQuality), 10) || defaultQuality));

  switch (toolId) {
    case 'jpg-to-png':
    case 'webp-to-png': {
      const buf = await sharp(raw).rotate().keepMetadata().png().toBuffer();
      return writeOutputBuffer(buf, 'png', baseName);
    }

    case 'png-to-jpg':
    case 'webp-to-jpg': {
      const buf = await sharp(raw)
        .rotate()
        .keepMetadata()
        .flatten({ background: '#ffffff' })
        .jpeg({ quality, chromaSubsampling: '4:4:4' })
        .toBuffer();
      return writeOutputBuffer(buf, 'jpg', baseName);
    }

    case 'jpg-to-webp':
    case 'png-to-webp': {
      const buf = await sharp(raw).rotate().keepMetadata().webp({ lossless: true }).toBuffer();
      return writeOutputBuffer(buf, 'webp', baseName);
    }

    case 'image-compressor': {
      const ext = primary.extension.toLowerCase();
      let pipeline = sharp(raw);
      let outExt = ext === 'jpeg' ? 'jpg' : ext;
      if (outExt === 'png') {
        pipeline = pipeline.png({ compressionLevel: 9, palette: true, quality });
      } else if (outExt === 'webp') {
        pipeline = pipeline.webp({ quality });
      } else {
        outExt = 'jpg';
        pipeline = pipeline.jpeg({ quality, mozjpeg: true });
      }
      const buf = await pipeline.toBuffer();
      return writeOutputBuffer(buf, outExt, `${baseName}-compressed`);
    }

    case 'image-resizer': {
      const width = options.width ? parseInt(options.width, 10) : null;
      const height = options.height ? parseInt(options.height, 10) : null;
      if (!width && !height) {
        throw new AppError('Please specify at least width or height.', 400, 'INVALID_DIMENSIONS');
      }
      const outExt = primary.extension === 'jpeg' ? 'jpg' : primary.extension;
      const buf = await sharp(raw)
        .resize({ width: width || undefined, height: height || undefined, fit: 'inside', withoutEnlargement: false })
        .toBuffer();
      return writeOutputBuffer(buf, outExt, `${baseName}-resized`);
    }

    case 'image-cropper': {
      const meta = await sharp(raw).metadata();
      const left = Math.max(0, parseInt(options.left || '0', 10));
      const top = Math.max(0, parseInt(options.top || '0', 10));
      const width = Math.min(meta.width - left, Math.max(1, parseInt(options.width || '200', 10)));
      const height = Math.min(meta.height - top, Math.max(1, parseInt(options.height || '200', 10)));
      if (width <= 0 || height <= 0) {
        throw new AppError('Crop region is outside the image bounds.', 400, 'INVALID_CROP');
      }
      const outExt = primary.extension === 'jpeg' ? 'jpg' : primary.extension;
      const buf = await sharp(raw).extract({ left, top, width, height }).toBuffer();
      return writeOutputBuffer(buf, outExt, `${baseName}-cropped`);
    }

    case 'image-rotator': {
      const angle = parseInt(options.angle || '90', 10);
      const outExt = primary.extension === 'jpeg' ? 'jpg' : primary.extension;
      const buf = await sharp(raw).rotate(angle).toBuffer();
      return writeOutputBuffer(buf, outExt, `${baseName}-rotated`);
    }

    case 'image-converter': {
      const target = (options.format || 'webp').toLowerCase();
      const allowed = ['png', 'jpg', 'webp', 'avif', 'tiff'];
      if (!allowed.includes(target)) {
        throw new AppError(`Unsupported target format "${target}".`, 400, 'INVALID_FORMAT');
      }
      const sourceFormat = primary.extension.toLowerCase() === 'jpeg' ? 'jpg' : primary.extension.toLowerCase();
      if (sourceFormat === target) {
        return writeOutputBuffer(raw, target, baseName);
      }

      let pipeline = sharp(raw).rotate().keepMetadata();
      if (target === 'jpg') {
        pipeline = pipeline.flatten({ background: '#ffffff' }).jpeg({ quality, chromaSubsampling: '4:4:4' });
      }
      else if (target === 'png') pipeline = pipeline.png();
      else if (target === 'webp') pipeline = pipeline.webp({ lossless: true });
      else if (target === 'avif') pipeline = pipeline.avif({ lossless: true });
      else if (target === 'tiff') pipeline = pipeline.tiff();
      const buf = await pipeline.toBuffer();
      return writeOutputBuffer(buf, target, baseName);
    }

    case 'svg-to-png': {
      const width = options.width ? Math.min(8192, Math.max(16, parseInt(options.width, 10))) : undefined;
      let pipeline = sharp(raw, { density: 150 });
      if (width) pipeline = pipeline.resize({ width });
      const buf = await pipeline.png().toBuffer();
      return writeOutputBuffer(buf, 'png', baseName);
    }

    default:
      throw new AppError(`Image tool "${toolId}" is not supported.`, 400, 'UNSUPPORTED_TOOL');
  }
}
