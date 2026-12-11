import { api } from './api.js';

export async function uploadFiles(toolId, files, onProgress) {
  const formData = new FormData();
  formData.append('toolId', toolId);
  for (const file of files) {
    formData.append('files', file);
  }

  const res = await api.post('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (evt) => {
      if (evt.total && onProgress) {
        onProgress(Math.round((evt.loaded / evt.total) * 100));
      }
    },
  });

  return res.data.data.files;
}
