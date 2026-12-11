import { Link } from 'react-router-dom';
import { ShieldCheck, Zap, Clock, ArrowRight } from 'lucide-react';
import SEO from '../seo/SEO.jsx';
import { buildFaqSchema, buildOrganizationSchema, buildWebSiteSchema } from '../seo/structuredData.js';
import HeroSection from '../components/sections/HeroSection.jsx';
import PopularTools from '../components/sections/PopularTools.jsx';
import CategorySection from '../components/sections/CategorySection.jsx';
import FAQSection from '../components/sections/FAQSection.jsx';

const HOME_FAQS = [
  {
    q: 'Do I need to install any software to use Filetive?',
    a: 'No. Filetive runs directly in your browser and processes files securely on our backend servers without desktop downloads.',
  },
  {
    q: 'What file types and sizes are supported?',
    a: 'Filetive supports PDF, JPG, PNG, WebP, SVG, DOCX, TXT, HTML, XLSX, CSV, JSON, MP3, WAV, MP4, WebM, ZIP, and TAR up to 50 MB per upload.',
  },
  {
    q: 'How long are uploaded and converted files kept?',
    a: 'Temporary files are automatically deleted by our scheduled cleanup worker after the configured retention window (default 30 minutes).',
  },
  {
    q: 'Why are some tools marked as Planned?',
    a: 'Filetive only enables tools whose real conversion pipeline is active and verified. Tools requiring external workers such as LibreOffice or qpdf are clearly marked as Planned.',
  },
];

export default function Home() {
  return (
    <>
      <SEO
        title="Filetive — Every File. Every Format. One Place."
        description="Convert, compress, edit and manage your PDFs, images, documents, spreadsheets, audio, video, and archives online with Filetive."
        canonicalPath="/"
        structuredData={[buildOrganizationSchema(), buildWebSiteSchema(), buildFaqSchema(HOME_FAQS)]}
      />

      <HeroSection />
      <PopularTools />
      <CategorySection />

      {/* How Filetive Works */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h2 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-ink">How Filetive Works</h2>
          <p className="mt-1.5 text-[15px] text-ink-secondary">Three straightforward steps from upload to download.</p>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              step: '01',
              title: 'Choose Your Tool',
              desc: 'Pick any PDF, image, document, spreadsheet, media, or archive utility from the directory.',
            },
            {
              step: '02',
              title: 'Upload & Configure',
              desc: 'Drop your file into the uploader, adjust optional settings like quality or page range, and start.',
            },
            {
              step: '03',
              title: 'Download Result',
              desc: 'Your file is validated, processed in an isolated job queue, and ready for immediate download.',
            },
          ].map((item) => (
            <div key={item.step} className="rounded-card border border-line bg-surface p-6">
              <span className="font-mono text-[13px] font-semibold text-brand">{item.step}</span>
              <h3 className="mt-2 text-[18px] font-semibold text-ink">{item.title}</h3>
              <p className="mt-2 text-[14px] text-ink-secondary leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Why Choose Filetive */}
      <section className="border-y border-line bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <h2 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-ink mb-8">Why Choose Filetive</h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-card border border-line bg-bg p-6">
              <ShieldCheck className="h-6 w-6 text-brand" />
              <h3 className="mt-4 text-[18px] font-semibold text-ink">Signature Validation</h3>
              <p className="mt-2 text-[14px] text-ink-secondary leading-relaxed">
                Every upload is checked for file signature, extension, and size before processing begins.
              </p>
            </div>
            <div className="rounded-card border border-line bg-bg p-6">
              <Zap className="h-6 w-6 text-brand" />
              <h3 className="mt-4 text-[18px] font-semibold text-ink">Dedicated Processing Engines</h3>
              <p className="mt-2 text-[14px] text-ink-secondary leading-relaxed">
                Powered by Sharp, pdf-lib, PDF.js, FFmpeg, and SheetJS for accurate, format-specific output.
              </p>
            </div>
            <div className="rounded-card border border-line bg-bg p-6">
              <Clock className="h-6 w-6 text-brand" />
              <h3 className="mt-4 text-[18px] font-semibold text-ink">Automatic Retention Cleanup</h3>
              <p className="mt-2 text-[14px] text-ink-secondary leading-relaxed">
                Uploaded and converted files are stored with randomized IDs and automatically purged after expiration.
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <FAQSection faqs={HOME_FAQS} />
      </div>

      {/* Final CTA */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="rounded-card border border-line bg-surface p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <h2 className="text-[24px] sm:text-[28px] font-bold text-ink">Ready to convert your files?</h2>
            <p className="mt-1.5 text-[15px] text-ink-secondary">
              Browse all available tools across PDF, images, documents, spreadsheets, audio, video, and archives.
            </p>
          </div>
          <Link
            to="/tools"
            className="inline-flex shrink-0 items-center gap-2 rounded-btn bg-brand px-5 py-3 text-[14px] font-medium text-white hover:bg-brand-hover transition-colors"
          >
            Browse All Tools
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
