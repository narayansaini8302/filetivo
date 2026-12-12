import SEO from '../seo/SEO.jsx';
import { buildBreadcrumbSchema } from '../seo/structuredData.js';
import Breadcrumb from '../components/common/Breadcrumb.jsx';

export default function PrivacyPolicy() {
  const breadcrumbs = [{ label: 'Home', href: '/' }, { label: 'Privacy Policy', href: '/privacy-policy' }];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <SEO
        title="Privacy Policy | Filetivo"
        description="Read how Filetivo handles uploaded files, temporary storage, automatic deletion, and privacy."
        canonicalPath="/privacy-policy"
        structuredData={buildBreadcrumbSchema(breadcrumbs)}
      />
      <Breadcrumb items={breadcrumbs} />

      <h1 className="text-[32px] sm:text-[40px] font-bold tracking-tight text-ink">Privacy Policy</h1>
      <div className="mt-6 space-y-6 text-[15px] text-ink-secondary leading-relaxed">
        <section>
          <h2 className="text-[20px] font-semibold text-ink">1. File Processing &amp; Retention</h2>
          <p className="mt-2">
            Files uploaded to Filetivo are stored temporarily using randomized identifiers solely to perform the
            requested conversion or utility operation. Temporary uploads and output files expire automatically based on
            the server retention policy (default 30 minutes) and are purged by scheduled cleanup jobs.
          </p>
        </section>
        <section>
          <h2 className="text-[20px] font-semibold text-ink">2. Data We Do Not Collect</h2>
          <p className="mt-2">
            Filetivo does not require account registration to convert files, does not sell user files, and does not
            inspect file contents beyond automated signature validation and conversion processing.
          </p>
        </section>
        <section>
          <h2 className="text-[20px] font-semibold text-ink">3. Local Preferences</h2>
          <p className="mt-2">
            Your light or dark theme preference is stored locally in your browser&apos;s localStorage under the key{' '}
            <code className="font-mono text-ink">filetivo-theme</code>.
          </p>
        </section>
        <section>
          <h2 className="text-[20px] font-semibold text-ink">4. Performance Measurements</h2>
          <p className="mt-2">
            We use Vercel Speed Insights to measure site performance, including page loading and interaction metrics.
            These measurements are used to monitor and improve the website and are separate from uploaded file contents.
            See Vercel&apos;s privacy information for details about its data processing.
          </p>
        </section>
      </div>
    </div>
  );
}
