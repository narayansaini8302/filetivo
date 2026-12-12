import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, Search, X } from 'lucide-react';
import ThemeToggle from '../common/ThemeToggle.jsx';
import ToolSearch from '../tools/ToolSearch.jsx';

const NAV_LINKS = [
  { label: 'All Tools', to: '/tools' },
  { label: 'PDF', to: '/pdf-tools' },
  { label: 'Images', to: '/image-tools' },
  { label: 'Documents', to: '/document-tools' },
  { label: 'Media', to: '/video-tools' },
];

const MOBILE_EXTRA_LINKS = [
  { label: 'Audio', to: '/audio-tools' },
  { label: 'Spreadsheets', to: '/spreadsheet-tools' },
  { label: 'Archives', to: '/archive-tools' },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const closeAll = () => {
    setMobileOpen(false);
    setMobileSearchOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link to="/" onClick={closeAll} className="flex items-center gap-2.5 font-bold text-[18px] tracking-tight text-ink">
            <img src="/logo.webp" alt="Filetivo logo" className="h-8 w-8 object-contain" />
            <span>Filetivo</span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `rounded-btn px-3 py-2 text-[14px] font-medium transition-colors ${
                    isActive ? 'bg-brand-soft text-brand' : 'text-ink-secondary hover:text-ink hover:bg-surface'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="hidden md:flex flex-1 max-w-sm items-center gap-3">
          <ToolSearch compact placeholder="Search tools..." />
          <ThemeToggle />
        </div>

        <div className="flex md:hidden items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setMobileSearchOpen((prev) => !prev);
              setMobileOpen(false);
            }}
            aria-label="Toggle search"
            aria-expanded={mobileSearchOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-btn border border-line bg-surface text-ink"
          >
            {mobileSearchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
          </button>
          <ThemeToggle />
          <button
            type="button"
            onClick={() => {
              setMobileOpen((prev) => !prev);
              setMobileSearchOpen(false);
            }}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-btn border border-line bg-surface text-ink"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileSearchOpen && (
        <div className="md:hidden border-t border-line bg-bg px-4 py-3">
          <ToolSearch compact placeholder="Search any file tool..." onNavigate={closeAll} />
        </div>
      )}

      {mobileOpen && (
        <div className="md:hidden border-t border-line bg-bg px-4 py-4 space-y-4 shadow-lg">
          <ToolSearch compact placeholder="Search any file tool..." onNavigate={closeAll} />
          <nav aria-label="Mobile navigation" className="grid grid-cols-2 gap-2">
            {[...NAV_LINKS, ...MOBILE_EXTRA_LINKS].map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={closeAll}
                className={({ isActive }) =>
                  `flex min-h-[44px] items-center justify-center rounded-btn px-3 py-2.5 text-[14px] font-medium border transition-colors ${
                    isActive
                      ? 'border-brand bg-brand-soft text-brand'
                      : 'border-line bg-surface text-ink hover:border-brand'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
