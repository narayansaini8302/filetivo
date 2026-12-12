import { Helmet } from 'react-helmet-async';

const SITE_URL = 'https://filetivo.in';
const SOCIAL_IMAGE = `${SITE_URL}/og-image.png`;

export default function SEO({
  title,
  description,
  canonicalPath = '/',
  keywords = [],
  noindex = false,
  structuredData = null,
}) {
  const canonicalUrl = `${SITE_URL}${canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`}`;
  const fullTitle = title || 'Filetivo — Every File. Every Format. One Place.';
  const metaDesc =
    description ||
    'Convert, compress, edit and manage your PDFs, images, documents, spreadsheets, audio, video, and archives online with Filetivo.';

  const schemas = Array.isArray(structuredData) ? structuredData.filter(Boolean) : structuredData ? [structuredData] : [];

  return (
    <Helmet>
      <html lang="en" />
      <title>{fullTitle}</title>
      <meta name="description" content={metaDesc} />
      {keywords.length > 0 && <meta name="keywords" content={keywords.join(', ')} />}
      <link rel="canonical" href={canonicalUrl} />
      <meta name="robots" content={noindex ? 'noindex, nofollow' : 'index, follow'} />

      <meta property="og:type" content="website" />
      <meta property="og:site_name" content="Filetivo" />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={metaDesc} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={SOCIAL_IMAGE} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content="Filetivo — Every File. Every Format. One Place." />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={metaDesc} />
      <meta name="twitter:image" content={SOCIAL_IMAGE} />
      <meta name="twitter:image:alt" content="Filetivo — Every File. Every Format. One Place." />

      {schemas.map((schema, idx) => (
        <script key={idx} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Helmet>
  );
}
