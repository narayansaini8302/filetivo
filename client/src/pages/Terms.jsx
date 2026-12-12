import SEO from '../seo/SEO.jsx';
import { buildBreadcrumbSchema } from '../seo/structuredData.js';
import Breadcrumb from '../components/common/Breadcrumb.jsx';

export default function Terms() {
  const breadcrumbs = [{ label: 'Home', href: '/' }, { label: 'Terms & Conditions', href: '/terms' }];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <SEO
        title="Terms & Conditions | Filetivo"
        description="Terms of service for using Filetivo online file conversion and utility tools."
        canonicalPath="/terms"
        structuredData={buildBreadcrumbSchema(breadcrumbs)}
      />
      <Breadcrumb items={breadcrumbs} />

      <h1 className="text-[32px] sm:text-[40px] font-bold tracking-tight text-ink">Terms &amp; Conditions</h1>
      <div className="mt-6 space-y-6 text-[15px] text-ink-secondary leading-relaxed">
        <section>
          <h2 className="text-[20px] font-semibold text-ink">1. Acceptable Use</h2>
          <p className="mt-2">
            You may use Filetivo only for lawful file conversions on files you own or are authorized to process. You
            must not upload malicious executables, attempt to bypass upload limits, or abuse API rate limits.
          </p>
        </section>
        <section>
          <h2 className="text-[20px] font-semibold text-ink">2. Service Availability</h2>
          <p className="mt-2">
            Filetivo provides conversion utilities on an &ldquo;as-is&rdquo; basis. Always keep a backup copy of your
            original files before converting or compressing.
          </p>
        </section>
      </div>
    </div>
  );
}
