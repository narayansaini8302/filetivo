import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import ToolIcon from '../common/ToolIcon.jsx';

export default function ToolCard({ tool }) {
  if (!tool.available) {
    return (
      <div className="flex flex-col justify-between rounded-card border border-line bg-surface p-5 opacity-75">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-btn bg-elevated border border-line text-ink-muted">
              <ToolIcon name={tool.icon} className="h-5 w-5" />
            </span>
            <span className="rounded-btn border border-line bg-bg px-2 py-0.5 font-mono text-[11px] text-ink-muted">
              Planned
            </span>
          </div>
          <h3 className="mt-4 text-[18px] font-semibold text-ink">{tool.name}</h3>
          <p className="mt-1.5 text-[14px] text-ink-secondary leading-relaxed">{tool.description}</p>
        </div>
        <div className="mt-4 pt-3 border-t border-line flex items-center justify-between text-[12px] font-mono text-ink-muted">
          <span>
            {tool.inputFormats[0]?.toUpperCase()} &rarr; {tool.outputFormats[0]?.toUpperCase()}
          </span>
          <span>Requires Worker</span>
        </div>
      </div>
    );
  }

  return (
    <Link
      to={`/${tool.slug}`}
      className="group flex flex-col justify-between rounded-card border border-line bg-bg p-4 sm:p-5 transition-all hover:border-brand hover:bg-surface active:scale-[0.99] focus-visible:border-brand"
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-btn bg-brand-soft text-brand">
            <ToolIcon name={tool.icon} className="h-5 w-5" />
          </span>
          <span className="font-mono text-[11px] uppercase text-ink-muted">
            {tool.inputFormats[0]} &rarr; {tool.outputFormats[0]}
          </span>
        </div>
        <h3 className="mt-4 text-[18px] font-semibold text-ink group-hover:text-brand transition-colors">
          {tool.name}
        </h3>
        <p className="mt-1.5 text-[14px] text-ink-secondary leading-relaxed">{tool.description}</p>
      </div>
      <div className="mt-4 pt-3 border-t border-line flex items-center justify-between text-[13px] font-medium text-brand">
        <span>Open tool</span>
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
      </div>
    </Link>
  );
}
