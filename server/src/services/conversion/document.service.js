import fs from 'fs/promises';
import path from 'path';
import mammoth from 'mammoth';
import PDFKitDocument from 'pdfkit';
import { writeOutputBuffer } from '../storage/storage.service.js';
import { AppError } from '../../middleware/error.middleware.js';

function textToPdfBuffer(text) {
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

function stripHtmlTags(html) {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<\/(p|div|h1|h2|h3|h4|h5|h6|li|tr)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function processDocumentTool(toolId, inputFiles) {
  const primary = inputFiles[0];
  const baseName = path.basename(primary.originalFilename, path.extname(primary.originalFilename));

  switch (toolId) {
    case 'word-to-txt': {
      const buf = await fs.readFile(primary.storageLocation);
      const result = await mammoth.extractRawText({ buffer: buf });
      return writeOutputBuffer(Buffer.from(result.value || '', 'utf8'), 'txt', baseName);
    }

    case 'txt-to-pdf': {
      const text = await fs.readFile(primary.storageLocation, 'utf8');
      const pdfBuf = await textToPdfBuffer(text);
      return writeOutputBuffer(pdfBuf, 'pdf', baseName);
    }

    case 'docx-to-html': {
      const buf = await fs.readFile(primary.storageLocation);
      const result = await mammoth.convertToHtml({ buffer: buf });
      const safeBody = (result.value || '')
        .replace(/<script[\s\S]*?<\/script>/gi, '')
        .replace(/\son\w+\s*=\s*(['"]).*?\1/gi, '');
      const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${baseName}</title></head><body>${safeBody}</body></html>`;
      return writeOutputBuffer(Buffer.from(html, 'utf8'), 'html', baseName);
    }

    case 'html-to-pdf': {
      const html = await fs.readFile(primary.storageLocation, 'utf8');
      const plain = stripHtmlTags(html);
      const pdfBuf = await textToPdfBuffer(plain);
      return writeOutputBuffer(pdfBuf, 'pdf', baseName);
    }

    default:
      throw new AppError(`Document tool "${toolId}" is not supported.`, 400, 'UNSUPPORTED_TOOL');
  }
}
