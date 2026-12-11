import { Link } from 'react-router-dom';
import SEO from '../seo/SEO.jsx';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center">
      <SEO title="404 – Page Not Found | Filetive" description="The requested page could not be found." noindex />
      <p className="font-mono text-[14px] font-semibold text-brand">404</p>
      <h1 className="mt-2 text-[32px] sm:text-[40px] font-bold text-ink">Page Not Found</h1>
      <p className="mt-3 text-[16px] text-ink-secondary">
        The page or tool you are looking for does not exist or may have moved.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          to="/"
          className="rounded-btn bg-brand px-5 py-2.5 text-[14px] font-medium text-white hover:bg-brand-hover transition-colors"
        >
          Go to Homepage
        </Link>
        <Link
          to="/tools"
          className="rounded-btn border border-line bg-surface px-5 py-2.5 text-[14px] font-medium text-ink hover:bg-elevated transition-colors"
        >
          Browse All Tools
        </Link>
      </div>
    </div>
  );
}
