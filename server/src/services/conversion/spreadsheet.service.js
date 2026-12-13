import fs from 'fs/promises';
import path from 'path';
import * as XLSX from 'xlsx';
import PDFKitDocument from 'pdfkit';
import { writeOutputBuffer } from '../storage/storage.service.js';
import { AppError } from '../../middleware/error.middleware.js';

function sheetsToPdfBuffer(sheets) {
  return new Promise((resolve, reject) => {
    const doc = new PDFKitDocument({ margin: 36, size: 'A4', layout: 'landscape' });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    sheets.forEach((sheet, index) => {
      if (index > 0) doc.addPage();
      doc.font('Helvetica-Bold').fontSize(14).text(sheet.name, { align: 'left' });
      doc.moveDown(0.6);
      doc.font('Helvetica').fontSize(9);

      for (const row of sheet.rows) {
        const line = row.map((cell) => String(cell ?? '')).join('  |  ');
        doc.text(line, { lineGap: 3 });
      }
    });
    doc.end();
  });
}

export async function processSpreadsheetTool(toolId, inputFiles) {
  const primary = inputFiles[0];
  const baseName = path.basename(primary.originalFilename, path.extname(primary.originalFilename));

  switch (toolId) {
    case 'xlsx-to-csv':
    case 'excel-to-csv': {
      const buf = await fs.readFile(primary.storageLocation);
      const wb = XLSX.read(buf, { type: 'buffer' });
      const firstSheet = wb.SheetNames[0];
      if (!firstSheet) throw new AppError('Spreadsheet contains no sheets.', 400, 'EMPTY_WORKBOOK');
      const csv = XLSX.utils.sheet_to_csv(wb.Sheets[firstSheet]);
      return writeOutputBuffer(Buffer.from(csv, 'utf8'), 'csv', baseName);
    }

    case 'csv-to-xlsx': {
      const text = await fs.readFile(primary.storageLocation, 'utf8');
      const wb = XLSX.read(text, { type: 'string' });
      const outBuf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
      return writeOutputBuffer(Buffer.from(outBuf), 'xlsx', baseName);
    }

    case 'csv-to-json': {
      const text = await fs.readFile(primary.storageLocation, 'utf8');
      const wb = XLSX.read(text, { type: 'string' });
      const firstSheet = wb.SheetNames[0];
      const rows = firstSheet ? XLSX.utils.sheet_to_json(wb.Sheets[firstSheet]) : [];
      return writeOutputBuffer(Buffer.from(JSON.stringify(rows, null, 2), 'utf8'), 'json', baseName);
    }

    case 'json-to-csv': {
      const raw = await fs.readFile(primary.storageLocation, 'utf8');
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch {
        throw new AppError('Invalid JSON file.', 400, 'INVALID_JSON');
      }
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      const ws = XLSX.utils.json_to_sheet(arr);
      const csv = XLSX.utils.sheet_to_csv(ws);
      return writeOutputBuffer(Buffer.from(csv, 'utf8'), 'csv', baseName);
    }

    case 'excel-to-pdf': {
      const buf = await fs.readFile(primary.storageLocation);
      const wb = XLSX.read(buf, { type: 'buffer' });
      if (wb.SheetNames.length === 0) throw new AppError('Spreadsheet contains no sheets.', 400, 'EMPTY_WORKBOOK');
      const sheets = wb.SheetNames.map((name) => ({
        name,
        rows: XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: '', blankrows: true }),
      }));
      const pdfBuf = await sheetsToPdfBuffer(sheets);
      return writeOutputBuffer(pdfBuf, 'pdf', baseName);
    }

    default:
      throw new AppError(`Spreadsheet tool "${toolId}" is not supported.`, 400, 'UNSUPPORTED_TOOL');
  }
}
