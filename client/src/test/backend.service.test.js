import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

async function loadBackendService() {
  vi.resetModules();
  return import('../services/backend.service.js');
}

describe('backend startup service', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shares an in-flight health request', async () => {
    let resolveFetch;
    fetch.mockReturnValue(
      new Promise((resolve) => {
        resolveFetch = resolve;
      })
    );
    const { wakeBackend } = await loadBackendService();

    const firstRequest = wakeBackend();
    const secondRequest = wakeBackend();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith('/api/health');

    resolveFetch({ ok: true, json: async () => ({ status: 'ok' }) });
    await expect(Promise.all([firstRequest, secondRequest])).resolves.toEqual([
      { status: 'ok' },
      { status: 'ok' },
    ]);
  });

  it('allows another health request after a failed wake attempt', async () => {
    fetch
      .mockResolvedValueOnce({ ok: false, status: 503 })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ status: 'ok' }) });
    const { wakeBackend } = await loadBackendService();

    await expect(wakeBackend()).rejects.toThrow('status 503');
    await expect(wakeBackend()).resolves.toEqual({ status: 'ok' });
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
