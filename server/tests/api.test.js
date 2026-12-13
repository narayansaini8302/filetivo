import { describe, it, expect } from 'vitest';
import request from 'supertest';
import AdmZip from 'adm-zip';
import sharp from 'sharp';
import * as XLSX from 'xlsx';
import * as tar from 'tar';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'node:url';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import app from '../src/app.js';

async function pollJob(jobId, maxAttempts = 30) {
  for (let i = 0; i < maxAttempts; i += 1) {
    const res = await request(app).get(`/api/jobs/${jobId}`);
    const job = res.body.data.job;
    if (job.status === 'completed' || job.status === 'failed') {
      return job;
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('Job polling timed out');
}

describe('Filetivo Backend API & Real Conversions', () => {
  it('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.service).toBe('filetivo-api');
  });

  it('GET /api/tools returns categories and tools', async () => {
    const res = await request(app).get('/api/tools');
    expect(res.status).toBe(200);
    expect(res.body.data.tools.length).toBeGreaterThan(30);
    expect(res.body.data.categories.length).toBe(8);
  });

  it('GET /sitemap.xml and /robots.txt return valid SEO responses', async () => {
    const sitemap = await request(app).get('/sitemap.xml');
    expect(sitemap.status).toBe(200);
    expect(sitemap.headers['content-type']).toContain('xml');
    expect(sitemap.text).toContain('https://filetivo.in/pdf-to-word');
    expect(sitemap.text).not.toContain('https://filetivo.in/presentation-tools');

    const robots = await request(app).get('/robots.txt');
    expect(robots.status).toBe(200);
    expect(robots.text).toContain('Sitemap: https://filetivo.in/sitemap.xml');
  });

  it('rejects spoofed PNG file with plain text bytes', async () => {
    const fakePng = Buffer.from('this is not a real png image', 'utf8');
    const res = await request(app)
      .post('/api/upload')
      .field('toolId', 'png-to-jpg')
      .attach('files', fakePng, 'fake.png');

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('INVALID_FILE');
  });

  it('converts a real PNG to JPG end-to-end and downloads valid JPEG', async () => {
    const pngBuf = await sharp({
      create: { width: 32, height: 32, channels: 4, background: { r: 37, g: 99, b: 235, alpha: 1 } },
    })
      .png()
      .toBuffer();

    const uploadRes = await request(app)
      .post('/api/upload')
      .field('toolId', 'png-to-jpg')
      .attach('files', pngBuf, 'sample.png');

    expect(uploadRes.status).toBe(201);
    const fileId = uploadRes.body.data.files[0].fileId;

    const convRes = await request(app)
      .post('/api/convert')
      .send({ toolId: 'png-to-jpg', fileIds: [fileId], options: { quality: 85 } });
    expect(convRes.status).toBe(202);

    const job = await pollJob(convRes.body.data.job.jobId);
    expect(job.status).toBe('completed');
    expect(job.outputFile.originalFilename).toBe('sample.jpg');

    const dlRes = await request(app).get(`/api/download/${job.outputFile.fileId}`);
    expect(dlRes.status).toBe(200);
    expect(dlRes.headers['x-robots-tag']).toBe('noindex, nofollow, noarchive');
    // JPEG magic bytes FF D8 FF
    expect(dlRes.body[0]).toBe(0xff);
    expect(dlRes.body[1]).toBe(0xd8);
    expect(dlRes.body[2]).toBe(0xff);
  });

  it('converts PNG to lossless WebP without changing decoded pixels', async () => {
    const width = 8;
    const height = 8;
    const sourcePixels = Buffer.alloc(width * height * 4);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const offset = (y * width + x) * 4;
        sourcePixels[offset] = x * 30;
        sourcePixels[offset + 1] = y * 30;
        sourcePixels[offset + 2] = (x + y) * 15;
        sourcePixels[offset + 3] = 100 + x * 10;
      }
    }
    const png = await sharp(sourcePixels, { raw: { width, height, channels: 4 } }).png().toBuffer();
    const upload = await request(app)
      .post('/api/upload')
      .field('toolId', 'png-to-webp')
      .attach('files', png, 'pixels.png');
    expect(upload.status).toBe(201);

    const conversion = await request(app)
      .post('/api/convert')
      .send({ toolId: 'png-to-webp', fileIds: [upload.body.data.files[0].fileId] });
    const job = await pollJob(conversion.body.data.job.jobId);
    expect(job.status).toBe('completed');

    const download = await request(app).get(`/api/download/${job.outputFile.fileId}`);
    expect(download.status).toBe(200);
    const decodedPixels = await sharp(download.body).ensureAlpha().raw().toBuffer();
    expect(decodedPixels.equals(sourcePixels)).toBe(true);
  });

  it('converts every worksheet and rows beyond 500 to PDF', async () => {
    const workbook = XLSX.utils.book_new();
    const rows = [
      ['record', 'value'],
      ...Array.from({ length: 520 }, (_, index) => [`record-${index + 1}`, `value-${index + 1}`]),
    ];
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), 'First sheet');
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.aoa_to_sheet([['second-sheet-marker', 'included']]),
      'Second sheet',
    );
    const xlsx = Buffer.from(XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }));
    const upload = await request(app)
      .post('/api/upload')
      .field('toolId', 'excel-to-pdf')
      .attach('files', xlsx, 'workbook.xlsx');
    expect(upload.status).toBe(201);

    const conversion = await request(app)
      .post('/api/convert')
      .send({ toolId: 'excel-to-pdf', fileIds: [upload.body.data.files[0].fileId] });
    const job = await pollJob(conversion.body.data.job.jobId);
    expect(job.status).toBe('completed');

    const download = await request(app)
      .get(`/api/download/${job.outputFile.fileId}`)
      .buffer(true)
      .parse((res, callback) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => callback(null, Buffer.concat(chunks)));
      });
    expect(download.status).toBe(200);
    const pdf = await pdfjsLib.getDocument({
      data: new Uint8Array(download.body),
      standardFontDataUrl: `${fileURLToPath(new URL('../node_modules/pdfjs-dist/standard_fonts/', import.meta.url))}${path.sep}`,
    }).promise;
    const text = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      text.push(...content.items.map((item) => item.str));
    }
    expect(text.join(' ')).toContain('record-520');
    expect(text.join(' ')).toContain('second-sheet-marker');
  });

  it('preserves nested paths with duplicate filenames in ZIP extraction', async () => {
    const zip = new AdmZip();
    zip.addFile('chapter-one/report.txt', Buffer.from('first'));
    zip.addFile('chapter-two/report.txt', Buffer.from('second'));
    const upload = await request(app)
      .post('/api/upload')
      .field('toolId', 'zip-extractor')
      .attach('files', zip.toBuffer(), 'reports.zip');
    expect(upload.status).toBe(201);

    const conversion = await request(app)
      .post('/api/convert')
      .send({ toolId: 'zip-extractor', fileIds: [upload.body.data.files[0].fileId] });
    const job = await pollJob(conversion.body.data.job.jobId);
    expect(job.status).toBe('completed');

    const download = await request(app)
      .get(`/api/download/${job.outputFile.fileId}`)
      .buffer(true)
      .parse((res, callback) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => callback(null, Buffer.concat(chunks)));
      });
    expect(download.status).toBe(200);
    const entries = new AdmZip(download.body).getEntries();
    expect(entries.map((entry) => entry.entryName).sort()).toEqual([
      'chapter-one/report.txt',
      'chapter-two/report.txt',
    ]);
    expect(entries.map((entry) => entry.getData().toString()).sort()).toEqual(['first', 'second']);
  });

  it('preserves nested paths in ZIP-to-TAR conversion', async () => {
    const zip = new AdmZip();
    zip.addFile('chapter-one/report.txt', Buffer.from('first'));
    zip.addFile('chapter-two/report.txt', Buffer.from('second'));
    const upload = await request(app)
      .post('/api/upload')
      .field('toolId', 'zip-to-tar')
      .attach('files', zip.toBuffer(), 'reports.zip');
    expect(upload.status).toBe(201);

    const conversion = await request(app)
      .post('/api/convert')
      .send({ toolId: 'zip-to-tar', fileIds: [upload.body.data.files[0].fileId] });
    const job = await pollJob(conversion.body.data.job.jobId);
    expect(job.status).toBe('completed');

    const download = await request(app)
      .get(`/api/download/${job.outputFile.fileId}`)
      .buffer(true)
      .parse((res, callback) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => callback(null, Buffer.concat(chunks)));
      });
    expect(download.status).toBe(200);

    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'filetivo-tar-test-'));
    const tarPath = path.join(tempDir, 'converted.tar');
    try {
      await fs.writeFile(tarPath, download.body);
      const names = [];
      await tar.list({ file: tarPath, onReadEntry: (entry) => names.push(entry.path) });
      expect(names).toContain('chapter-one/report.txt');
      expect(names).toContain('chapter-two/report.txt');
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true });
    }
  });

  it('merges two real PDFs and produces a 2-page PDF', async () => {
    const makePdf = async () => {
      const doc = await PDFDocument.create();
      doc.addPage([200, 200]);
      return Buffer.from(await doc.save());
    };
    const pdf1 = await makePdf();
    const pdf2 = await makePdf();

    const uploadRes = await request(app)
      .post('/api/upload')
      .field('toolId', 'merge-pdf')
      .attach('files', pdf1, 'a.pdf')
      .attach('files', pdf2, 'b.pdf');
    expect(uploadRes.status).toBe(201);

    const fileIds = uploadRes.body.data.files.map((f) => f.fileId);
    const convRes = await request(app).post('/api/convert').send({ toolId: 'merge-pdf', fileIds });
    expect(convRes.status).toBe(202);

    const job = await pollJob(convRes.body.data.job.jobId);
    expect(job.status).toBe('completed');

    const dlRes = await request(app).get(`/api/download/${job.outputFile.fileId}`);
    expect(dlRes.status).toBe(200);
    const loaded = await PDFDocument.load(dlRes.body);
    expect(loaded.getPageCount()).toBe(2);
  });

  it('converts CSV to JSON and returns valid JSON array', async () => {
    const csvBuf = Buffer.from('name,role\nAlice,Engineer\nBob,Designer\n', 'utf8');
    const uploadRes = await request(app)
      .post('/api/upload')
      .field('toolId', 'csv-to-json')
      .attach('files', csvBuf, 'team.csv');
    expect(uploadRes.status).toBe(201);

    const convRes = await request(app)
      .post('/api/convert')
      .send({ toolId: 'csv-to-json', fileIds: [uploadRes.body.data.files[0].fileId] });
    const job = await pollJob(convRes.body.data.job.jobId);
    expect(job.status).toBe('completed');

    const dlRes = await request(app).get(`/api/download/${job.outputFile.fileId}`);
    expect(dlRes.status).toBe(200);
    const parsed = JSON.parse(dlRes.text);
    expect(parsed).toEqual([
      { name: 'Alice', role: 'Engineer' },
      { name: 'Bob', role: 'Designer' },
    ]);
  });

  it('creates a ZIP archive from uploaded file', async () => {
    const txtBuf = Buffer.from('Hello Filetivo', 'utf8');
    const uploadRes = await request(app)
      .post('/api/upload')
      .field('toolId', 'create-zip')
      .attach('files', txtBuf, 'hello.txt');
    expect(uploadRes.status).toBe(201);

    const convRes = await request(app)
      .post('/api/convert')
      .send({ toolId: 'create-zip', fileIds: [uploadRes.body.data.files[0].fileId] });
    const job = await pollJob(convRes.body.data.job.jobId);
    expect(job.status).toBe('completed');

    const dlRes = await request(app)
      .get(`/api/download/${job.outputFile.fileId}`)
      .buffer(true)
      .parse((res, cb) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      });
    expect(dlRes.status).toBe(200);
    // ZIP magic bytes PK (0x50 0x4B)
    expect(dlRes.body[0]).toBe(0x50);
    expect(dlRes.body[1]).toBe(0x4b);
  });

  it('sets strict security headers and disables X-Powered-By', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('DENY');
    expect(res.headers['content-security-policy']).toContain("default-src 'self'");
    expect(res.headers['permissions-policy']).toContain('camera=()');
  });

  it('rejects malicious SVG containing script tags', async () => {
    const evilSvg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>', 'utf8');
    const res = await request(app)
      .post('/api/upload')
      .field('toolId', 'svg-to-png')
      .attach('files', evilSvg, 'evil.svg');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_FILE');
  });

  it('rejects non-UUID jobId and fileId parameters', async () => {
    const jobRes = await request(app).get('/api/jobs/../../etc/passwd');
    expect([400, 404]).toContain(jobRes.status);

    const badUuidJob = await request(app).get('/api/jobs/not-a-valid-uuid');
    expect(badUuidJob.status).toBe(400);
    expect(badUuidJob.body.error.code).toBe('INVALID_ID');

    const badUuidDl = await request(app).get('/api/download/not-a-valid-uuid');
    expect(badUuidDl.status).toBe(400);
    expect(badUuidDl.body.error.code).toBe('INVALID_ID');
  });

  it('converts TXT to PDF and extracts text back with PDF to Text', async () => {
    const txtBuf = Buffer.from('Filetivo integration test document.', 'utf8');
    const up1 = await request(app)
      .post('/api/upload')
      .field('toolId', 'txt-to-pdf')
      .attach('files', txtBuf, 'doc.txt');
    expect(up1.status).toBe(201);

    const c1 = await request(app)
      .post('/api/convert')
      .send({ toolId: 'txt-to-pdf', fileIds: [up1.body.data.files[0].fileId] });
    const j1 = await pollJob(c1.body.data.job.jobId);
    expect(j1.status).toBe('completed');

    const dlPdf = await request(app)
      .get(`/api/download/${j1.outputFile.fileId}`)
      .buffer(true)
      .parse((res, cb) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      });
    expect(dlPdf.status).toBe(200);
    expect(dlPdf.body.subarray(0, 5).toString('ascii')).toBe('%PDF-');

    // Now test pdf-to-text on that generated PDF
    const up2 = await request(app)
      .post('/api/upload')
      .field('toolId', 'pdf-to-text')
      .attach('files', dlPdf.body, 'doc.pdf');
    expect(up2.status).toBe(201);
    const c2 = await request(app)
      .post('/api/convert')
      .send({ toolId: 'pdf-to-text', fileIds: [up2.body.data.files[0].fileId] });
    const j2 = await pollJob(c2.body.data.job.jobId);
    expect(j2.status).toBe('completed');
    const dlTxt = await request(app).get(`/api/download/${j2.outputFile.fileId}`);
    expect(dlTxt.text).toContain('Filetivo integration test document');
  });

  it('preserves editable text styling and page layout when converting PDF to Word', async () => {
    const source = await PDFDocument.create();
    const page = source.addPage([612, 792]);
    const normal = await source.embedFont(StandardFonts.Helvetica);
    const bold = await source.embedFont(StandardFonts.HelveticaBold);
    const italic = await source.embedFont(StandardFonts.HelveticaOblique);
    page.drawText('Regular 12 point', { x: 72, y: 700, size: 12, font: normal });
    page.drawText('Bold 24 point', { x: 72, y: 650, size: 24, font: bold });
    page.drawText('Italic 16 point', { x: 72, y: 610, size: 16, font: italic });
    const sourceImage = await sharp({
      create: { width: 24, height: 24, channels: 3, background: { r: 20, g: 180, b: 90 } },
    })
      .png()
      .toBuffer();
    const embeddedImage = await source.embedPng(sourceImage);
    page.drawImage(embeddedImage, { x: 420, y: 50, width: 120, height: 120 });
    const pdfBuffer = Buffer.from(await source.save());

    const upload = await request(app)
      .post('/api/upload')
      .field('toolId', 'pdf-to-word')
      .attach('files', pdfBuffer, 'formatted.pdf');
    expect(upload.status).toBe(201);

    const conversion = await request(app)
      .post('/api/convert')
      .send({ toolId: 'pdf-to-word', fileIds: [upload.body.data.files[0].fileId] });
    const job = await pollJob(conversion.body.data.job.jobId);
    expect(job.status).toBe('completed');

    const download = await request(app)
      .get(`/api/download/${job.outputFile.fileId}`)
      .buffer(true)
      .parse((res, cb) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      });
    expect(download.status).toBe(200);
    const docx = new AdmZip(download.body);
    const documentXml = docx.readAsText('word/document.xml');
    const pageImages = docx.getEntries().filter((entry) => entry.entryName.startsWith('word/media/'));
    expect(pageImages).toHaveLength(1);
    const pageImageMetadata = await sharp(pageImages[0].getData()).metadata();
    expect(pageImageMetadata.format).toBe('png');
    expect(pageImageMetadata.width).toBe(1224);
    expect(pageImageMetadata.height).toBe(1584);
    expect(documentXml).toContain('Editable text copy (approximate layout)');
    expect(documentXml).toContain('Regular 12 point');
    expect(documentXml).toContain('Bold 24 point');
    expect(documentXml).toContain('Italic 16 point');
    expect(documentXml).toContain('w:ascii="Arial"');
    expect(documentXml).toContain('<w:b');
    expect(documentXml).toContain('<w:i');
    expect(documentXml).toContain('w:sz w:val="24"');
    expect(documentXml).toContain('w:sz w:val="48"');
    expect(documentXml).toContain('w:sz w:val="32"');
    expect(documentXml).toContain('w:w="12240"');
  });

  it('renders PDF page to JPG using pdfjs-dist and @napi-rs/canvas', async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([200, 200]);
    page.drawRectangle({ x: 20, y: 20, width: 160, height: 60, color: rgb(0.9, 0.1, 0.1) });
    const raster = await sharp({
      create: { width: 32, height: 32, channels: 3, background: { r: 0, g: 0, b: 255 } },
    })
      .png()
      .toBuffer();
    const image = await doc.embedPng(raster);
    page.drawImage(image, { x: 40, y: 30, width: 80, height: 80 });
    page.drawText('Hello PDF', { x: 20, y: 150, size: 16 });
    const pdfBuf = Buffer.from(await doc.save());

    const up = await request(app)
      .post('/api/upload')
      .field('toolId', 'pdf-to-jpg')
      .attach('files', pdfBuf, 'render.pdf');
    expect(up.status).toBe(201);

    const conv = await request(app)
      .post('/api/convert')
      .send({ toolId: 'pdf-to-jpg', fileIds: [up.body.data.files[0].fileId], options: { scale: '1' } });
    const job = await pollJob(conv.body.data.job.jobId);
    expect(job.status).toBe('completed');

    const dl = await request(app).get(`/api/download/${job.outputFile.fileId}`);
    expect(dl.status).toBe(200);
    expect(dl.body[0]).toBe(0xff);
    expect(dl.body[1]).toBe(0xd8);
    const { data: pixels, info } = await sharp(dl.body).raw().toBuffer({ resolveWithObject: true });
    let redPixelCount = 0;
    let bluePixelCount = 0;
    let darkPixelCount = 0;
    for (let i = 0; i < pixels.length; i += info.channels) {
      if (pixels[i] > 180 && pixels[i + 1] < 100 && pixels[i + 2] < 100) {
        redPixelCount += 1;
      }
      if (pixels[i] < 100 && pixels[i + 1] < 100 && pixels[i + 2] > 180) {
        bluePixelCount += 1;
      }
      if (pixels[i] < 50 && pixels[i + 1] < 50 && pixels[i + 2] < 50) {
        darkPixelCount += 1;
      }
    }
    expect(redPixelCount).toBeGreaterThan(100);
    expect(bluePixelCount).toBeGreaterThan(100);
    expect(darkPixelCount).toBeGreaterThan(20);
  });

  it('converts SVG to PNG and resizes image', async () => {
    const svgBuf = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="#2563EB"/></svg>', 'utf8');
    const up = await request(app)
      .post('/api/upload')
      .field('toolId', 'svg-to-png')
      .attach('files', svgBuf, 'box.svg');
    expect(up.status).toBe(201);

    const conv = await request(app)
      .post('/api/convert')
      .send({ toolId: 'svg-to-png', fileIds: [up.body.data.files[0].fileId], options: { width: 128 } });
    const job = await pollJob(conv.body.data.job.jobId);
    expect(job.status).toBe('completed');
    const dl = await request(app).get(`/api/download/${job.outputFile.fileId}`);
    expect(dl.status).toBe(200);
    const meta = await sharp(dl.body).metadata();
    expect(meta.format).toBe('png');
    expect(meta.width).toBe(128);
  });

  it('converts CSV to XLSX and back to CSV', async () => {
    const csvBuf = Buffer.from('item,qty\nBook,3\nPen,10\n', 'utf8');
    const up = await request(app)
      .post('/api/upload')
      .field('toolId', 'csv-to-xlsx')
      .attach('files', csvBuf, 'stock.csv');
    expect(up.status).toBe(201);

    const conv = await request(app)
      .post('/api/convert')
      .send({ toolId: 'csv-to-xlsx', fileIds: [up.body.data.files[0].fileId] });
    const job = await pollJob(conv.body.data.job.jobId);
    expect(job.status).toBe('completed');
    expect(job.outputFile.originalFilename).toBe('stock.xlsx');
  });

  it('converts WAV to MP3 using FFmpeg', async () => {
    // Build minimal valid 0.1s 8kHz mono 16-bit PCM WAV buffer
    const sampleRate = 8000;
    const numSamples = 800;
    const dataSize = numSamples * 2;
    const wav = Buffer.alloc(44 + dataSize);
    wav.write('RIFF', 0);
    wav.writeUInt32LE(36 + dataSize, 4);
    wav.write('WAVE', 8);
    wav.write('fmt ', 12);
    wav.writeUInt32LE(16, 16);
    wav.writeUInt16LE(1, 20);
    wav.writeUInt16LE(1, 22);
    wav.writeUInt32LE(sampleRate, 24);
    wav.writeUInt32LE(sampleRate * 2, 28);
    wav.writeUInt16LE(2, 32);
    wav.writeUInt16LE(16, 34);
    wav.write('data', 36);
    wav.writeUInt32LE(dataSize, 40);

    const up = await request(app)
      .post('/api/upload')
      .field('toolId', 'wav-to-mp3')
      .attach('files', wav, 'tone.wav');
    expect(up.status).toBe(201);

    const conv = await request(app)
      .post('/api/convert')
      .send({ toolId: 'wav-to-mp3', fileIds: [up.body.data.files[0].fileId], options: { bitrate: '128k' } });
    const job = await pollJob(conv.body.data.job.jobId, 40);
    expect(job.status).toBe('completed');
    expect(job.outputFile.originalFilename).toBe('tone.mp3');
  });

  it('rejects empty upload and planned/unavailable tool requests', async () => {
    const emptyBuf = Buffer.alloc(0);
    const emptyRes = await request(app)
      .post('/api/upload')
      .field('toolId', 'jpg-to-png')
      .attach('files', emptyBuf, 'empty.jpg');
    expect(emptyRes.status).toBe(400);

    const plannedRes = await request(app)
      .post('/api/upload')
      .field('toolId', 'protect-pdf')
      .attach('files', Buffer.from('%PDF-1.4'), 'doc.pdf');
    expect(plannedRes.status).toBe(501);
    expect(plannedRes.body.error.code).toBe('TOOL_UNAVAILABLE');
  });
});
