import SEO from '../seo/SEO.jsx';
import { buildBreadcrumbSchema } from '../seo/structuredData.js';
import Breadcrumb from '../components/common/Breadcrumb.jsx';
import FAQSection from '../components/sections/FAQSection.jsx';

const GENERAL_FAQS = [
  {
    q: 'Is Filetivo free to use?',
    a: 'Yes, all active online file conversion and utility tools on Filetivo are free to use without installing desktop software.',
  },
  {
    q: 'What is the maximum upload size?',
    a: 'Each uploaded file can be up to 50 MB. Multi-file tools like Merge PDF and Create ZIP accept up to 20 files per batch.',
  },
  {
    q: 'How does Filetivo validate uploaded files?',
    a: 'Filetivo checks file extensions, sizes, and binary file signatures (magic bytes) on the backend before processing.',
  },
  {
    q: 'When are my temporary files deleted?',
    a: 'Temporary uploads and converted outputs are scheduled for automatic deletion after 30 minutes.',
  },
];

export default function FAQPage() {
  const breadcrumbs = [{ label: 'Home', href: '/' }, { label: 'FAQ', href: '/faq' }];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <SEO
        title="Frequently Asked Questions | Filetivo"
        description="Answers to common questions about Filetivo file conversion, supported formats, limits, and temporary file cleanup."
        canonicalPath="/faq"
        structuredData={buildBreadcrumbSchema(breadcrumbs)}
      />
      <Breadcrumb items={breadcrumbs} />
      <h1 className="text-[32px] sm:text-[40px] font-bold tracking-tight text-ink">Frequently Asked Questions</h1>
      <FAQSection faqs={GENERAL_FAQS} title="General Questions" />
    </div>
  );
}
