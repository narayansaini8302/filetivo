import { api } from './api.js';

export async function startConversion(toolId, fileIds, options = {}) {
  const res = await api.post('/convert', { toolId, fileIds, options });
  return res.data.data.job;
}

export async function fetchJobStatus(jobId) {
  const res = await api.get(`/jobs/${jobId}`);
  return res.data.data.job;
}
