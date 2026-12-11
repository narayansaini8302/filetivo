import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { getPopularTools } from '../../config/tools.config.js';
import ToolGrid from '../tools/ToolGrid.jsx';

export default function PopularTools() {
  const popular = getPopularTools();

  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h2 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-ink">Popular Tools</h2>
          <p className="mt-1.5 text-[15px] text-ink-secondary">
            Fast, reliable conversions ready in your browser.
          </p>
        </div>
        <Link
          to="/tools"
          className="inline-flex items-center gap-1.5 text-[14px] font-medium text-brand hover:underline"
        >
          View all tools
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
      <ToolGrid tools={popular} />
    </section>
  );
}
