import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { api } from '../services/api.js';
import DownloadResult from '../components/tools/DownloadResult.jsx';

vi.mock('../services/api.js', () => ({
  api: { get: vi.fn() },
  extractApiError: (_error, fallback) => fallback,
}));

const originalCreateObjectURL = URL.createObjectURL;
const originalRevokeObjectURL = URL.revokeObjectURL;

describe('DownloadResult', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    if (originalCreateObjectURL) URL.createObjectURL = originalCreateObjectURL;
    else delete URL.createObjectURL;
    if (originalRevokeObjectURL) URL.revokeObjectURL = originalRevokeObjectURL;
    else delete URL.revokeObjectURL;
  });

  it('downloads the file through a browser blob URL', async () => {
    const blob = new Blob(['pdf data'], { type: 'application/pdf' });
    api.get.mockResolvedValue({ data: blob });
    URL.createObjectURL = vi.fn(() => 'blob:download');
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    render(
      <DownloadResult
        outputFile={{ fileId: 'file-id', originalFilename: 'result.pdf', fileSize: 8 }}
        onReset={() => {}}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Download result.pdf' }));

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/download/file-id', { responseType: 'blob' });
      expect(HTMLAnchorElement.prototype.click).toHaveBeenCalled();
    });
    expect(URL.createObjectURL).toHaveBeenCalledWith(blob);
  });
});
