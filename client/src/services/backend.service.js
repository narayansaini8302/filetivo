const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

let wakeRequest = null;

export function wakeBackend() {
  if (!wakeRequest) {
    const healthUrl = `${API_BASE_URL.replace(/\/+$/, '')}/health`;
    wakeRequest = fetch(healthUrl)
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Backend health check failed with status ${response.status}.`);
        }
        const data = await response.json();
        if (data?.status !== 'ok') {
          throw new Error('The backend health check did not succeed.');
        }
        return data;
      })
      .catch((error) => {
        wakeRequest = null;
        throw error;
      });
  }
  return wakeRequest;
}
