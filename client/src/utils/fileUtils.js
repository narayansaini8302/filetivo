import { getExtension } from './formatUtils.js';

export const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

export function validateFilesClient(files, allowedExtensions = [], multiple = false) {
  if (!files || files.length === 0) {
    return { valid: false, error: 'Please select at least one file.' };
  }
  if (!multiple && files.length > 1) {
    return { valid: false, error: 'This tool accepts only 1 file at a time.' };
  }
  for (const file of files) {
    if (file.size === 0) {
      return { valid: false, error: `"${file.name}" is empty.` };
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return { valid: false, error: `"${file.name}" exceeds the 50 MB limit.` };
    }
    const ext = getExtension(file.name);
    if (allowedExtensions.length > 0 && !allowedExtensions.includes(ext)) {
      return {
        valid: false,
        error: `"${file.name}" has unsupported extension .${ext || 'unknown'}. Accepted: ${allowedExtensions
          .map((e) => `.${e.toUpperCase()}`)
          .join(', ')}`,
      };
    }
  }
  return { valid: true, error: null };
}
