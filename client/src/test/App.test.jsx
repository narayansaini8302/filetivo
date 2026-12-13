import { beforeEach, describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import App from '../App.jsx';
import { wakeBackend } from '../services/backend.service.js';

vi.mock('../services/backend.service.js', () => ({
  wakeBackend: vi.fn(),
}));

beforeEach(() => {
  wakeBackend.mockReset().mockResolvedValue({ status: 'ok' });
});

function renderAt(route = '/') {
  return render(
    <HelmetProvider>
      <ThemeProvider>
        <MemoryRouter initialEntries={[route]}>
          <App />
        </MemoryRouter>
      </ThemeProvider>
    </HelmetProvider>
  );
}

describe('Filetivo Frontend', () => {
  it('wakes the backend when the frontend opens and retries if it is unavailable', async () => {
    wakeBackend.mockRejectedValueOnce(new Error('Backend unavailable'));
    renderAt('/');

    expect(await screen.findByRole('alert')).toHaveTextContent('conversion service could not be reached');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    await waitFor(() => expect(wakeBackend).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
  });

  it('renders homepage headline and popular tools', async () => {
    renderAt('/');
    expect(await screen.findByRole('heading', { level: 1, name: /Everything You Need for Your Files/i })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { level: 2, name: 'Popular Tools' })).toBeInTheDocument();
  });

  it('toggles dark mode class on documentElement', async () => {
    renderAt('/');
    const [btn] = await screen.findAllByRole('button', { name: /switch to dark mode/i });
    fireEvent.click(btn);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    const [lightBtn] = await screen.findAllByRole('button', { name: /switch to light mode/i });
    fireEvent.click(lightBtn);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('renders individual tool page and validates invalid file extension', async () => {
    renderAt('/jpg-to-png');
    expect(await screen.findByRole('heading', { level: 1, name: /JPG to PNG Online/i })).toBeInTheDocument();
    const input = document.querySelector('input[type="file"]');
    const badFile = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    fireEvent.change(input, { target: { files: [badFile] } });
    expect(screen.getByRole('alert')).toHaveTextContent(/unsupported extension/i);
  });

  it('renders category page and All Tools filtering', async () => {
    renderAt('/pdf-tools');
    expect(await screen.findByRole('heading', { level: 1, name: 'PDF Tools' })).toBeInTheDocument();

    renderAt('/tools');
    const filterInput = await screen.findByLabelText('Filter tools');
    fireEvent.change(filterInput, { target: { value: 'WebP' } });
    expect(await screen.findByText('JPG to WebP')).toBeInTheDocument();
  });

  it('noindexes planned categories and sets social preview metadata', async () => {
    renderAt('/presentation-tools');
    await screen.findByRole('heading', { level: 1, name: 'Presentation Tools' });
    await waitFor(() => {
      expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
      expect(document.head.querySelector('meta[property="og:image"]')).toHaveAttribute(
        'content',
        'https://filetivo.in/og-image.png'
      );
      expect(document.head.querySelector('meta[name="twitter:image"]')).toHaveAttribute(
        'content',
        'https://filetivo.in/og-image.png'
      );
    });
  });

  it('renders 404 page for unknown routes', async () => {
    renderAt('/non-existent-route-xyz');
    expect(await screen.findByRole('heading', { level: 1, name: /Page Not Found/i })).toBeInTheDocument();
  });
});
