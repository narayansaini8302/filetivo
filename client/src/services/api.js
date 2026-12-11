import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000,
});

export function getDownloadUrl(fileId) {
  const base = API_BASE_URL.replace(/\/$/, '');
  return `${base}/download/${fileId}`;
}

export function extractApiError(err, fallback = 'Something went wrong. Please try again.') {
  return err?.response?.data?.error?.message || err?.message || fallback;
}
