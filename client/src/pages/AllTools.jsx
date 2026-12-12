import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import SEO from '../seo/SEO.jsx';
import { CATEGORIES } from '../config/categories.config.js';
import { TOOLS } from '../config/tools.config.js';
import { buildBreadcrumbSchema } from '../seo/structuredData.js';
import Breadcrumb from '../components/common/Breadcrumb.jsx';
import ToolGrid from '../components/tools/ToolGrid.jsx';

export default function AllTools() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get('q') || '';
  const [query, setQuery] = useState(initialQ);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const breadcrumbs = [{ label: 'Home', href: '/' }, { label: 'All Tools', href: '/tools' }];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOLS.filter((tool) => {
      if (selectedCategory !== 'all' && tool.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.inputFormats.some((f) => f.includes(q)) ||
        tool.outputFormats.some((f) => f.includes(q))
      );
    });
  }, [query, selectedCategory]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SEO
        title="All File Conversion & Utility Tools | Filetivo"
        description="Browse all Filetivo online tools for PDF, images, documents, spreadsheets, audio, video, and archives."
        canonicalPath="/tools"
        structuredData={buildBreadcrumbSchema(breadcrumbs)}
      />

      <Breadcrumb items={breadcrumbs} />

      <div className="mb-8">
        <h1 className="text-[32px] sm:text-[38px] font-bold tracking-tight text-ink">All Filetivo Tools</h1>
        <p className="mt-2 text-[16px] text-ink-secondary">
          Filter by category or search by format to open any file utility.
        </p>
      </div>

      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`shrink-0 min-h-[40px] rounded-btn px-3.5 py-2 text-[13px] font-medium border transition-colors ${
              selectedCategory === 'all'
                ? 'border-brand bg-brand text-white'
                : 'border-line bg-surface text-ink-secondary hover:text-ink'
            }`}
          >
            All ({TOOLS.length})
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`shrink-0 min-h-[40px] rounded-btn px-3.5 py-2 text-[13px] font-medium border transition-colors ${
                selectedCategory === cat.id
                  ? 'border-brand bg-brand text-white'
                  : 'border-line bg-surface text-ink-secondary hover:text-ink'
              }`}
            >
              {cat.shortName}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (e.target.value) setSearchParams({ q: e.target.value });
            else setSearchParams({});
          }}
          placeholder="Filter tools by name or format..."
          aria-label="Filter tools"
          className="w-full md:w-72 min-h-[44px] rounded-btn border border-line bg-bg px-3.5 py-2 text-[16px] sm:text-[14px] text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
        />
      </div>

      <ToolGrid tools={filtered} emptyMessage="No tools match your current filter." />
    </div>
  );
}
