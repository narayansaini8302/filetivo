import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ArrowRight } from 'lucide-react';
import { getAvailableTools } from '../../config/tools.config.js';
import ToolIcon from '../common/ToolIcon.jsx';

const POPULAR_QUERIES = ['PDF to Word', 'Compress PDF', 'JPG to PNG', 'MP4 to MP3', 'Image Compressor'];

export default function ToolSearch({ placeholder = 'Search tools (e.g., PDF to Word, JPG to PNG, MP4 to MP3)...', compact = false, onNavigate }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef(null);
  const navigate = useNavigate();

  const availableTools = getAvailableTools();
  const trimmed = query.trim().toLowerCase();

  const matches = trimmed
    ? availableTools
        .filter(
          (t) =>
            t.name.toLowerCase().includes(trimmed) ||
            t.description.toLowerCase().includes(trimmed) ||
            t.inputFormats.some((f) => f.includes(trimmed)) ||
            t.outputFormats.some((f) => f.includes(trimmed))
        )
        .slice(0, 8)
    : [];

  useEffect(() => {
    function handleOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const goToTool = (slug) => {
    setOpen(false);
    setQuery('');
    if (onNavigate) onNavigate();
    navigate(`/${slug}`);
  };

  const handleKeyDown = (e) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setOpen(true);
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => Math.min(prev + 1, matches.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex >= 0 && matches[activeIndex]) {
        goToTool(matches[activeIndex].slug);
      } else if (matches.length > 0) {
        goToTool(matches[0].slug);
      } else if (trimmed) {
        setOpen(false);
        if (onNavigate) onNavigate();
        navigate(`/tools?q=${encodeURIComponent(query.trim())}`);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-ink-muted" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActiveIndex(-1);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label="Search Filetivo tools"
          aria-expanded={open}
          role="combobox"
          aria-autocomplete="list"
          className={`w-full rounded-btn border border-line bg-bg pl-10 pr-4 text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none ${
            compact ? 'min-h-[40px] py-2 text-[16px] md:text-[13px]' : 'min-h-[46px] py-3 text-[16px] sm:text-[15px]'
          }`}
        />
      </div>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-2 rounded-card border border-line bg-elevated shadow-lg overflow-hidden">
          {!trimmed ? (
            <div className="p-3">
              <p className="px-2 pb-2 text-[12px] font-medium uppercase tracking-wider text-ink-muted">
                Popular Searches
              </p>
              <div className="flex flex-wrap gap-1.5 px-1">
                {POPULAR_QUERIES.map((label) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      setQuery(label);
                      setActiveIndex(0);
                    }}
                    className="rounded-btn border border-line bg-surface px-2.5 py-1 text-[12px] text-ink hover:border-brand hover:text-brand transition-colors"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          ) : matches.length > 0 ? (
            <ul role="listbox" className="max-h-80 overflow-y-auto divide-y divide-line">
              {matches.map((tool, idx) => (
                <li key={tool.id} role="option" aria-selected={idx === activeIndex}>
                  <button
                    type="button"
                    onClick={() => goToTool(tool.slug)}
                    className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors ${
                      idx === activeIndex ? 'bg-brand-soft' : 'hover:bg-surface'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-btn bg-brand-soft text-brand">
                        <ToolIcon name={tool.icon} className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[14px] font-medium text-ink truncate">{tool.name}</p>
                        <p className="text-[12px] text-ink-secondary truncate">{tool.description}</p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-ink-muted" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-4 text-center text-[13px] text-ink-secondary">
              No matching tools found for &ldquo;{query}&rdquo;.{' '}
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  if (onNavigate) onNavigate();
                  navigate('/tools');
                }}
                className="font-medium text-brand hover:underline"
              >
                Browse all tools
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
