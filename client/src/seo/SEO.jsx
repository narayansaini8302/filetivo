import { Helmet } from 'react-helmet-async';

const SITE_URL = 'https://filetivo.in';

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

      <meta name="twitter:card" content="summary" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={metaDesc} />

      {schemas.map((schema, idx) => (
        <script key={idx} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Helmet>
  );
}
