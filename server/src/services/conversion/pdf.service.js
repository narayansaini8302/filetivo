import fs from 'fs/promises';
import path from 'path';
import { PDFDocument, degrees, rgb, StandardFonts } from 'pdf-lib';
import PDFKitDocument from 'pdfkit';
import sharp from 'sharp';
import archiver from 'archiver';
import { Document, Packer, Paragraph, TextRun } from 'docx';
import mammoth from 'mammoth';
import { createCanvas } from '@napi-rs/canvas';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { writeOutputBuffer } from '../storage/storage.service.js';
import { AppError } from '../../middleware/error.middleware.js';

function parsePageSelection(spec, totalPages) {
  if (!spec || !spec.trim()) {
    return Array.from({ length: totalPages }, (_, i) => i);
  }
  const indices = new Set();
  const parts = spec.split(',').map((p) => p.trim()).filter(Boolean);
  for (const part of parts) {
    if (part.includes('-')) {
      const [startStr, endStr] = part.split('-');
      const start = Math.max(1, parseInt(startStr, 10));
      const end = Math.min(totalPages, parseInt(endStr, 10));
      if (Number.isNaN(start) || Number.isNaN(end) || start > end) {
        throw new AppError(`Invalid page range "${part}".`, 400, 'INVALID_PAGE_RANGE');
      }
      for (let p = start; p <= end; p += 1) indices.add(p - 1);
    } else {
      const pageNum = parseInt(part, 10);
      if (Number.isNaN(pageNum) || pageNum < 1 || pageNum > totalPages) {
        throw new AppError(`Page number "${part}" is out of range (1-${totalPages}).`, 400, 'INVALID_PAGE_RANGE');
      }
      indices.add(pageNum - 1);
    }
  }
  return Array.from(indices).sort((a, b) => a - b);
}

function zipBuffers(entries) {
  return new Promise((resolve, reject) => {
    const archive = archiver('zip', { zlib: { level: 6 } });
    const chunks = [];
    archive.on('data', (chunk) => chunks.push(chunk));
    archive.on('end', () => resolve(Buffer.concat(chunks)));
    archive.on('error', reject);
    for (const entry of entries) {
      archive.append(entry.buffer, { name: entry.name });
    }
    archive.finalize();
  });
}

function createTextPdfBuffer(text) {
  return new Promise((resolve, reject) => {
    const doc = new PDFKitDocument({ margin: 50, size: 'A4' });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.font('Helvetica').fontSize(11).lineGap(4);
    doc.text(text || ' ', { align: 'left' });
    doc.end();
  });
}

async function extractPdfTextPages(pdfBuffer) {
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(pdfBuffer), verbosity: 0 });
  const pdf = await loadingTask.promise;
  const pages = [];
  for (let i = 1; i <= pdf.numPages; i += 1) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const strings = content.items.map((item) => item.str);
    pages.push(strings.join(' ').replace(/\s+/g, ' ').trim());
  }
  return pages;
}

export async function processPdfTool(toolId, inputFiles, options = {}) {
  const primary = inputFiles[0];
  const baseName = path.basename(primary.originalFilename, path.extname(primary.originalFilename));

  switch (toolId) {
    case 'merge-pdf': {
      if (inputFiles.length < 2) {
        throw new AppError('Please upload at least 2 PDF files to merge.', 400, 'INSUFFICIENT_FILES');
      }
      const merged = await PDFDocument.create();
      for (const file of inputFiles) {
        const bytes = await fs.readFile(file.storageLocation);
        const src = await PDFDocument.load(bytes);
        const copied = await merged.copyPages(src, src.getPageIndices());
        copied.forEach((p) => merged.addPage(p));
      }
      const outBytes = await merged.save({ useObjectStreams: true });
      return writeOutputBuffer(Buffer.from(outBytes), 'pdf', `${baseName}-merged`);
    }

    case 'split-pdf': {
      const bytes = await fs.readFile(primary.storageLocation);
      const src = await PDFDocument.load(bytes);
      const total = src.getPageCount();
      if (options.pages && options.pages.trim()) {
        const selected = parsePageSelection(options.pages, total);
        const outDoc = await PDFDocument.create();
        const copied = await outDoc.copyPages(src, selected);
        copied.forEach((p) => outDoc.addPage(p));
        const outBytes = await outDoc.save();
        return writeOutputBuffer(Buffer.from(outBytes), 'pdf', `${baseName}-split`);
      }
      const entries = [];
      for (let i = 0; i < total; i += 1) {
        const single = await PDFDocument.create();
        const [page] = await single.copyPages(src, [i]);
        single.addPage(page);
        const buf = Buffer.from(await single.save());
        entries.push({ name: `${baseName}-page-${i + 1}.pdf`, buffer: buf });
      }
      const zipBuf = await zipBuffers(entries);
      return writeOutputBuffer(zipBuf, 'zip', `${baseName}-pages`);
    }

    case 'compress-pdf': {
      const bytes = await fs.readFile(primary.storageLocation);
      const src = await PDFDocument.load(bytes);
      const outBytes = await src.save({ useObjectStreams: true, addDefaultPage: false });
      return writeOutputBuffer(Buffer.from(outBytes), 'pdf', `${baseName}-compressed`);
    }

    case 'rotate-pdf': {
      const angle = parseInt(options.angle || '90', 10);
      if (![90, 180, 270].includes(angle)) {
        throw new AppError('Rotation angle must be 90, 180, or 270.', 400, 'INVALID_OPTION');
      }
      const bytes = await fs.readFile(primary.storageLocation);
      const doc = await PDFDocument.load(bytes);
      for (const page of doc.getPages()) {
        const current = page.getRotation().angle;
        page.setRotation(degrees((current + angle) % 360));
      }
      const outBytes = await doc.save();
      return writeOutputBuffer(Buffer.from(outBytes), 'pdf', `${baseName}-rotated`);
    }

    case 'delete-pdf-pages': {
      const bytes = await fs.readFile(primary.storageLocation);
      const src = await PDFDocument.load(bytes);
      const total = src.getPageCount();
      const toDelete = new Set(parsePageSelection(options.pages || '1', total));
      const keep = [];
      for (let i = 0; i < total; i += 1) {
        if (!toDelete.has(i)) keep.push(i);
      }
      if (keep.length === 0) {
        throw new AppError('Cannot delete all pages from a PDF.', 400, 'EMPTY_RESULT');
      }
      const outDoc = await PDFDocument.create();
      const copied = await outDoc.copyPages(src, keep);
      copied.forEach((p) => outDoc.addPage(p));
      const outBytes = await outDoc.save();
      return writeOutputBuffer(Buffer.from(outBytes), 'pdf', `${baseName}-edited`);
    }

    case 'extract-pdf-pages': {
      const bytes = await fs.readFile(primary.storageLocation);
      const src = await PDFDocument.load(bytes);
      const total = src.getPageCount();
      const selected = parsePageSelection(options.pages || '1', total);
      const outDoc = await PDFDocument.create();
      const copied = await outDoc.copyPages(src, selected);
      copied.forEach((p) => outDoc.addPage(p));
      const outBytes = await outDoc.save();
      return writeOutputBuffer(Buffer.from(outBytes), 'pdf', `${baseName}-extracted`);
    }

    case 'reorder-pdf-pages': {
      const bytes = await fs.readFile(primary.storageLocation);
      const src = await PDFDocument.load(bytes);
      const total = src.getPageCount();
      let order;
      if (options.order && options.order.trim()) {
        order = options.order
          .split(',')
          .map((s) => parseInt(s.trim(), 10) - 1)
          .filter((n) => !Number.isNaN(n));
        if (order.length === 0 || order.some((n) => n < 0 || n >= total)) {
          throw new AppError(`Page order must use valid page numbers (1-${total}).`, 400, 'INVALID_PAGE_ORDER');
        }
      } else {
        // Default: reverse order if no explicit order specified
        order = Array.from({ length: total }, (_, i) => total - 1 - i);
      }
      const outDoc = await PDFDocument.create();
      const copied = await outDoc.copyPages(src, order);
      copied.forEach((p) => outDoc.addPage(p));
      const outBytes = await outDoc.save();
      return writeOutputBuffer(Buffer.from(outBytes), 'pdf', `${baseName}-reordered`);
    }

    case 'pdf-page-numbering': {
      const bytes = await fs.readFile(primary.storageLocation);
      const doc = await PDFDocument.load(bytes);
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const pages = doc.getPages();
      const pos = options.position || 'bottom-center';
      pages.forEach((page, idx) => {
        const { width } = page.getSize();
        const label = `${idx + 1} / ${pages.length}`;
        const textWidth = font.widthOfTextAtSize(label, 10);
        let x = (width - textWidth) / 2;
        if (pos === 'bottom-left') x = 36;
        if (pos === 'bottom-right') x = width - textWidth - 36;
        page.drawText(label, { x, y: 20, size: 10, font, color: rgb(0.35, 0.35, 0.35) });
      });
      const outBytes = await doc.save();
      return writeOutputBuffer(Buffer.from(outBytes), 'pdf', `${baseName}-numbered`);
    }

    case 'jpg-to-pdf':
    case 'png-to-pdf':
    case 'image-to-pdf': {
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

    case 'pdf-to-text': {
      const bytes = await fs.readFile(primary.storageLocation);
      const pages = await extractPdfTextPages(bytes);
      const text = pages.map((p, idx) => `--- Page ${idx + 1} ---\n${p}`).join('\n\n');
      return writeOutputBuffer(Buffer.from(text, 'utf8'), 'txt', baseName);
    }

    case 'text-to-pdf': {
      const text = await fs.readFile(primary.storageLocation, 'utf8');
      const pdfBuf = await createTextPdfBuffer(text);
      return writeOutputBuffer(pdfBuf, 'pdf', baseName);
    }

    case 'pdf-to-word': {
      const bytes = await fs.readFile(primary.storageLocation);
      const pages = await extractPdfTextPages(bytes);
      const paragraphs = [];
      pages.forEach((pageText, idx) => {
        if (idx > 0) {
          paragraphs.push(new Paragraph({ children: [new TextRun({ text: '', break: 1 })] }));
        }
        const lines = pageText.split(/(?<=[.!?])\s+/);
        for (const line of lines) {
          if (line.trim()) {
            paragraphs.push(new Paragraph({ children: [new TextRun(line.trim())] }));
          }
        }
      });
      if (paragraphs.length === 0) {
        paragraphs.push(new Paragraph({ children: [new TextRun('No extractable text found in PDF.')] }));
      }
      const doc = new Document({ sections: [{ children: paragraphs }] });
      const docxBuf = await Packer.toBuffer(doc);
      return writeOutputBuffer(docxBuf, 'docx', baseName);
    }

    case 'word-to-pdf': {
      const raw = await fs.readFile(primary.storageLocation);
      const result = await mammoth.extractRawText({ buffer: raw });
      const pdfBuf = await createTextPdfBuffer(result.value || '');
      return writeOutputBuffer(pdfBuf, 'pdf', baseName);
    }

    case 'pdf-to-jpg':
    case 'pdf-to-png': {
      const format = toolId === 'pdf-to-jpg' ? 'jpg' : 'png';
      const scale = Math.min(3, Math.max(0.5, parseFloat(options.scale || '1.5')));
      const bytes = await fs.readFile(primary.storageLocation);
      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(bytes), verbosity: 0 });
      const pdf = await loadingTask.promise;
      const rendered = [];

      for (let i = 1; i <= pdf.numPages; i += 1) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale });
        const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
        const context = canvas.getContext('2d');
        await page.render({ canvasContext: context, viewport }).promise;
        const pngBuf = canvas.toBuffer('image/png');
        const outBuf =
          format === 'jpg'
            ? await sharp(pngBuf).flatten({ background: '#ffffff' }).jpeg({ quality: 90 }).toBuffer()
            : pngBuf;
        rendered.push({ name: `${baseName}-page-${i}.${format}`, buffer: outBuf });
      }

      if (rendered.length === 1) {
        return writeOutputBuffer(rendered[0].buffer, format, baseName);
      }
      const zipBuf = await zipBuffers(rendered);
      return writeOutputBuffer(zipBuf, 'zip', `${baseName}-images`);
    }

    default:
      throw new AppError(`PDF tool "${toolId}" is not supported.`, 400, 'UNSUPPORTED_TOOL');
  }
}
