import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import App from '../App.jsx';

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

describe('Filetive Frontend', () => {
  it('renders homepage headline and popular tools', () => {
    renderAt('/');
    expect(screen.getByRole('heading', { level: 1, name: /Everything You Need for Your Files/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Popular Tools' })).toBeInTheDocument();
  });

  it('toggles dark mode class on documentElement', () => {
    renderAt('/');
    const [btn] = screen.getAllByRole('button', { name: /switch to dark mode/i });
    fireEvent.click(btn);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    const [lightBtn] = screen.getAllByRole('button', { name: /switch to light mode/i });
    fireEvent.click(lightBtn);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('renders individual tool page and validates invalid file extension', () => {
    renderAt('/jpg-to-png');
    expect(screen.getByRole('heading', { level: 1, name: /JPG to PNG Online/i })).toBeInTheDocument();
    const input = document.querySelector('input[type="file"]');
    const badFile = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    fireEvent.change(input, { target: { files: [badFile] } });
    expect(screen.getByRole('alert')).toHaveTextContent(/unsupported extension/i);
  });

  it('renders category page and All Tools filtering', () => {
    renderAt('/pdf-tools');
    expect(screen.getByRole('heading', { level: 1, name: 'PDF Tools' })).toBeInTheDocument();

    renderAt('/tools');
    const filterInput = screen.getByLabelText('Filter tools');
    fireEvent.change(filterInput, { target: { value: 'WebP' } });
    expect(screen.getByText('JPG to WebP')).toBeInTheDocument();
  });

  it('renders 404 page for unknown routes', () => {
    renderAt('/non-existent-route-xyz');
    expect(screen.getByRole('heading', { level: 1, name: /Page Not Found/i })).toBeInTheDocument();
  });
});
