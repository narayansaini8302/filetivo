import { Link } from 'react-router-dom';
import { CATEGORIES } from '../../config/categories.config.js';
import { getPopularTools } from '../../config/tools.config.js';

export default function Footer() {
  const popular = getPopularTools().slice(0, 6);

  return (
    <footer className="border-t border-line bg-surface mt-16">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 lg:grid-cols-4">
          <div className="col-span-2 lg:col-span-1">
            <Link to="/" className="inline-flex items-center gap-2 font-bold text-[18px] text-ink">
              <img src="/logo.webp" alt="Filetivo logo" className="h-7 w-7 object-contain" />
              <span>Filetivo</span>
            </Link>
            <p className="mt-3 text-[14px] text-ink-secondary leading-relaxed">
              Every File. Every Format. One Place. Reliable online file conversion and document utilities.
            </p>
            <p className="mt-3 font-mono text-[12px] text-ink-muted">https://filetivo.in</p>
          </div>

          <div>
            <h3 className="text-[13px] font-semibold uppercase tracking-wider text-ink">Categories</h3>
            <ul className="mt-3 space-y-2 text-[14px]">
              {CATEGORIES.map((cat) => (
                <li key={cat.id}>
                  <Link to={`/${cat.slug}`} className="text-ink-secondary hover:text-brand transition-colors">
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[13px] font-semibold uppercase tracking-wider text-ink">Popular Tools</h3>
            <ul className="mt-3 space-y-2 text-[14px]">
              {popular.map((tool) => (
                <li key={tool.id}>
                  <Link to={`/${tool.slug}`} className="text-ink-secondary hover:text-brand transition-colors">
                    {tool.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[13px] font-semibold uppercase tracking-wider text-ink">Company &amp; Legal</h3>
            <ul className="mt-3 space-y-2 text-[14px]">
              <li>
                <Link to="/about" className="text-ink-secondary hover:text-brand transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-ink-secondary hover:text-brand transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/faq" className="text-ink-secondary hover:text-brand transition-colors">
                  FAQ
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="text-ink-secondary hover:text-brand transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="text-ink-secondary hover:text-brand transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-line pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-ink-muted">
          <p>&copy; {new Date().getFullYear()} Filetivo (filetivo.in). All rights reserved.</p>
          <p>Temporary files are automatically deleted according to our retention policy.</p>
        </div>
      </div>
    </footer>
  );
}
