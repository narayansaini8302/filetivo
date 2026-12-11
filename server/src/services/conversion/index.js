import { getToolById } from '../../config/tools.registry.js';
import { AppError } from '../../middleware/error.middleware.js';
import { processPdfTool } from './pdf.service.js';
import { processImageTool } from './image.service.js';
import { processDocumentTool } from './document.service.js';
import { processSpreadsheetTool } from './spreadsheet.service.js';
import { processAudioTool } from './audio.service.js';
import { processVideoTool } from './video.service.js';
import { processArchiveTool } from './archive.service.js';

const CONVERSION_TIMEOUT_MS = 120_000;

function withTimeout(promise, ms) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(new AppError('File conversion timed out.', 504, 'CONVERSION_TIMEOUT'));
    }, ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer));
}

export async function executeConversion(toolId, inputFiles, options = {}) {
  const tool = getToolById(toolId);
  if (!tool) {
    throw new AppError(`Unknown tool "${toolId}".`, 404, 'TOOL_NOT_FOUND');
  }
  if (!tool.available) {
    throw new AppError(`Tool "${tool.name}" is currently planned and not yet available.`, 501, 'TOOL_UNAVAILABLE');
  }

  const run = () => {
    switch (tool.category) {
      case 'pdf':
        return processPdfTool(toolId, inputFiles, options);
      case 'image':
        return processImageTool(toolId, inputFiles, options);
      case 'document':
        return processDocumentTool(toolId, inputFiles, options);
      case 'spreadsheet':
        return processSpreadsheetTool(toolId, inputFiles, options);
      case 'audio':
        return processAudioTool(toolId, inputFiles, options);
      case 'video':
        return processVideoTool(toolId, inputFiles, options);
      case 'archive':
        return processArchiveTool(toolId, inputFiles, options);
      default:
        throw new AppError(`Category "${tool.category}" is not supported.`, 501, 'CATEGORY_UNSUPPORTED');
    }
  };

  return withTimeout(run(), CONVERSION_TIMEOUT_MS);
}
