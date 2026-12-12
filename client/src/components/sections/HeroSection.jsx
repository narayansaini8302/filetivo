import { Link } from 'react-router-dom';
import { ArrowRight, Upload } from 'lucide-react';
import ToolSearch from '../tools/ToolSearch.jsx';
import { getPopularTools } from '../../config/tools.config.js';

export default function HeroSection() {
  const shortcuts = getPopularTools().slice(0, 5);

  return (
    <section className="border-b border-line bg-surface">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-20 lg:px-8 text-center">
        <p className="inline-flex items-center gap-2 rounded-btn border border-line bg-bg px-3 py-1 font-mono text-[11px] sm:text-[12px] text-ink-secondary">
          Filetivo &middot; Every File. Every Format. One Place.
        </p>
        <h1 className="mt-4 sm:mt-5 text-[32px] sm:text-[48px] lg:text-[54px] font-bold tracking-tight text-ink leading-[1.12]">
          Everything You Need for Your Files.
        </h1>
        <p className="mx-auto mt-3 sm:mt-4 max-w-2xl text-[15px] sm:text-[18px] text-ink-secondary leading-relaxed">
          Convert, compress, edit and manage your documents, images and media with simple online tools.
        </p>

        <div className="mx-auto mt-6 sm:mt-8 max-w-2xl text-left">
          <ToolSearch />
        </div>

        <div className="mt-4 sm:mt-5 flex flex-wrap items-center justify-center gap-2">
          <span className="text-[12px] sm:text-[13px] text-ink-muted mr-1">Popular:</span>
          {shortcuts.map((tool) => (
            <Link
              key={tool.id}
              to={`/${tool.slug}`}
              className="rounded-btn border border-line bg-bg px-3 py-1.5 text-[13px] font-medium text-ink hover:border-brand hover:text-brand transition-colors"
            >
              {tool.name}
            </Link>
          ))}
        </div>

        <div className="mt-7 sm:mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
          <Link
            to="/tools"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-btn bg-brand px-5 py-3 text-[14px] font-medium text-white hover:bg-brand-hover transition-colors"
          >
            <Upload className="h-4 w-4" />
            Choose a Tool &amp; Upload
          </Link>
          <Link
            to="/pdf-tools"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-btn border border-line bg-bg px-5 py-3 text-[14px] font-medium text-ink hover:bg-elevated transition-colors"
          >
            Explore PDF Tools
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
