import { CATEGORIES } from '../config/categories.config.js';
import { getAvailableTools } from '../config/tools.config.js';

const STATIC_ROUTES = [
  { path: '/', page: 'Home' },
  { path: '/tools', page: 'AllTools' },
  { path: '/about', page: 'About' },
  { path: '/contact', page: 'Contact' },
  { path: '/privacy-policy', page: 'PrivacyPolicy' },
  { path: '/terms', page: 'Terms' },
  { path: '/faq', page: 'FAQPage' },
];

export function getRouteDefinitions() {
  return [
    ...STATIC_ROUTES,
    ...CATEGORIES.map((category) => ({
      path: `/${category.slug}`,
      page: 'CategoryPage',
      props: { category },
    })),
    ...getAvailableTools().map((tool) => ({
      path: `/${tool.slug}`,
      page: 'ToolPage',
      props: { tool },
    })),
    { path: '*', page: 'NotFound' },
  ];
}
