import { useState } from 'react';
import { uploadFiles } from '../services/upload.service.js';
import { extractApiError } from '../services/api.js';

export function useUpload() {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [uploadError, setUploadError] = useState(null);

  const upload = async (toolId, files) => {
    setUploading(true);
    setUploadProgress(0);
    setUploadError(null);
    try {
      const records = await uploadFiles(toolId, files, setUploadProgress);
      setUploadedFiles(records);
      return records;
    } catch (err) {
      const msg = extractApiError(err, 'File upload failed.');
      setUploadError(msg);
      throw new Error(msg);
    } finally {
      setUploading(false);
    }
  };

  const resetUpload = () => {
    setUploading(false);
    setUploadProgress(0);
    setUploadedFiles([]);
    setUploadError(null);
  };

  return {
    uploading,
    uploadProgress,
    uploadedFiles,
    uploadError,
    upload,
    resetUpload,
  };
}
