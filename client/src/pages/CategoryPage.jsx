import SEO from '../seo/SEO.jsx';
import { buildBreadcrumbSchema } from '../seo/structuredData.js';
import { getToolsByCategory, hasAvailableToolsInCategory } from '../config/tools.config.js';
import Breadcrumb from '../components/common/Breadcrumb.jsx';
import ToolGrid from '../components/tools/ToolGrid.jsx';

export default function CategoryPage({ category }) {
  const tools = getToolsByCategory(category.id);
  const breadcrumbs = [
    { label: 'Home', href: '/' },
    { label: 'All Tools', href: '/tools' },
    { label: category.name, href: `/${category.slug}` },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SEO
        title={category.seoTitle}
        description={category.seoDescription}
        canonicalPath={`/${category.slug}`}
        noindex={!hasAvailableToolsInCategory(category.id)}
        structuredData={buildBreadcrumbSchema(breadcrumbs)}
      />

      <Breadcrumb items={breadcrumbs} />

      <div className="mb-8">
        <h1 className="text-[32px] sm:text-[38px] font-bold tracking-tight text-ink">{category.name}</h1>
        <p className="mt-2 max-w-2xl text-[16px] text-ink-secondary">{category.description}</p>
      </div>

      <ToolGrid tools={tools} />
    </div>
  );
}
