import SEO from '../seo/SEO.jsx';
import { buildBreadcrumbSchema } from '../seo/structuredData.js';
import Breadcrumb from '../components/common/Breadcrumb.jsx';

export default function About() {
  const breadcrumbs = [{ label: 'Home', href: '/' }, { label: 'About Us', href: '/about' }];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <SEO
        title="About Filetivo | Online File Tools"
        description="Learn how Filetivo provides fast, reliable, and privacy-conscious file conversion tools in your browser."
        canonicalPath="/about"
        structuredData={buildBreadcrumbSchema(breadcrumbs)}
      />
      <Breadcrumb items={breadcrumbs} />

      <h1 className="text-[32px] sm:text-[40px] font-bold tracking-tight text-ink">About Filetivo</h1>
      <p className="mt-4 text-[16px] text-ink-secondary leading-relaxed">
        Filetivo (filetivo.in) is an all-in-one online file conversion and utility platform built with a focus on
        reliability, clean engineering, and straightforward usability.
      </p>

      <div className="mt-8 space-y-6 text-[15px] text-ink-secondary leading-relaxed">
        <section className="rounded-card border border-line bg-surface p-6">
          <h2 className="text-[20px] font-semibold text-ink">Our Philosophy</h2>
          <p className="mt-2">
            Every active tool on Filetivo is backed by a real server-side processing engine—including Sharp for images,
            pdf-lib and PDF.js for PDFs, FFmpeg for audio and video, SheetJS for spreadsheets, and Archiver for
            archives. If a format conversion requires an external worker that is not deployed, we mark it transparently
            as Planned.
          </p>
        </section>

        <section className="rounded-card border border-line bg-surface p-6">
          <h2 className="text-[20px] font-semibold text-ink">Security &amp; Temporary Storage</h2>
          <p className="mt-2">
            Uploaded files are validated by file signature, extension, and size, stored under randomized UUID
            identifiers, and automatically removed by our retention cleanup policy.
          </p>
        </section>
      </div>
    </div>
  );
}
