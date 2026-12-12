import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { CATEGORIES } from '../src/config/categories.config.js';
import { getAvailableTools, hasAvailableToolsInCategory } from '../src/config/tools.config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '../dist');
const serverEntry = path.resolve(distDir, 'server/entry-server.js');

async function prerender() {
  const template = await fs.readFile(path.join(distDir, 'index.html'), 'utf8');
  const { render } = await import(pathToFileURL(serverEntry).href);

  const staticRoutes = ['/', '/tools', '/about', '/contact', '/privacy-policy', '/terms', '/faq'];
  const categoryRoutes = CATEGORIES.map((c) => `/${c.slug}`);
  const indexableCategoryRoutes = CATEGORIES
    .filter((category) => hasAvailableToolsInCategory(category.id))
    .map((category) => `/${category.slug}`);
  const toolRoutes = getAvailableTools().map((t) => `/${t.slug}`);
  const allRoutes = [...staticRoutes, ...categoryRoutes, ...toolRoutes];
  const indexableRoutes = [...staticRoutes, ...indexableCategoryRoutes, ...toolRoutes];

  for (const route of allRoutes) {
    const { html, head } = render(route);
    const pageHtml = template
      .replace('<!--app-head-->', head)
      .replace('<!--app-html-->', html);

    if (route === '/') {
      await fs.writeFile(path.join(distDir, 'index.html'), pageHtml, 'utf8');
    } else {
      const outDir = path.join(distDir, route.replace(/^\//, ''));
      await fs.mkdir(outDir, { recursive: true });
      await fs.writeFile(path.join(outDir, 'index.html'), pageHtml, 'utf8');
    }
  }

  // Generate static sitemap.xml in dist/
  const baseUrl = 'https://filetivo.in';
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${indexableRoutes
  .map(
    (u) => `  <url>
    <loc>${baseUrl}${u}</loc>
    <changefreq>${u === '/' ? 'daily' : 'weekly'}</changefreq>
    <priority>${u === '/' ? '1.0' : '0.8'}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;
  await fs.writeFile(path.join(distDir, 'sitemap.xml'), sitemap, 'utf8');

  // Remove SSR server bundle from dist/server so dist/ is purely static output
  await fs.rm(path.join(distDir, 'server'), { recursive: true, force: true });

  console.log(`Prerendered ${allRoutes.length} SEO routes and generated sitemap.xml`);
}

prerender().catch((err) => {
  console.error('Prerender failed:', err);
  process.exit(1);
});
