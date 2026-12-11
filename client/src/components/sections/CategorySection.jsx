import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { CATEGORIES } from '../../config/categories.config.js';
import { getToolsByCategory } from '../../config/tools.config.js';
import ToolIcon from '../common/ToolIcon.jsx';

export default function CategorySection() {
  return (
    <section className="border-y border-line bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h2 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-ink">Browse by Category</h2>
          <p className="mt-1.5 text-[15px] text-ink-secondary">
            Every file workflow organized into dedicated, focused toolkits.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((cat) => {
            const availableCount = getToolsByCategory(cat.id).filter((t) => t.available).length;
            return (
              <Link
                key={cat.id}
                to={`/${cat.slug}`}
                className="group flex flex-col justify-between rounded-card border border-line bg-bg p-5 hover:border-brand transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-btn bg-brand-soft text-brand">
                      <ToolIcon name={cat.icon} className="h-5 w-5" />
                    </span>
                    <span className="font-mono text-[12px] text-ink-muted">
                      {availableCount} {availableCount === 1 ? 'tool' : 'tools'}
                    </span>
                  </div>
                  <h3 className="mt-4 text-[18px] font-semibold text-ink group-hover:text-brand transition-colors">
                    {cat.name}
                  </h3>
                  <p className="mt-1.5 text-[14px] text-ink-secondary leading-relaxed">{cat.description}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-line flex items-center justify-between text-[13px] font-medium text-brand">
                  <span>Explore {cat.shortName}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
