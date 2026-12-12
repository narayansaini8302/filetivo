import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { env } from './config/environment.js';
import { isDatabaseConnected } from './config/database.js';
import { CATEGORIES, getAvailableTools } from './config/tools.registry.js';
import { generalLimiter } from './middleware/rateLimit.middleware.js';
import { sanitizeRequestInputs } from './middleware/security.middleware.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';
import authRoutes from './routes/auth.routes.js';
import toolsRoutes from './routes/tools.routes.js';
import uploadRoutes from './routes/upload.routes.js';
import conversionRoutes from './routes/conversion.routes.js';

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    frameguard: { action: 'deny' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    hsts: { maxAge: 31536000, includeSubDomains: true },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'blob:'],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
  })
);

app.use((_req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  next();
});

const allowedOrigins = env.CLIENT_URL.split(',').map((s) => s.trim());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin) || env.NODE_ENV !== 'production') {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  })
);

app.use(compression());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(sanitizeRequestInputs);
app.use('/api', generalLimiter);

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    status: 'ok',
    service: 'filetivo-api',
    database: isDatabaseConnected() ? 'connected' : 'fallback',
    timestamp: new Date().toISOString(),
  });
});

app.get('/sitemap.xml', (_req, res) => {
  const baseUrl = 'https://filetivo.in';
  const staticPaths = ['/', '/tools', '/about', '/contact', '/privacy-policy', '/terms', '/faq'];
  const availableTools = getAvailableTools();
  const categoryPaths = CATEGORIES
    .filter((category) => availableTools.some((tool) => tool.category === category.id))
    .map((category) => `/${category.slug}`);
  const toolPaths = availableTools.map((t) => `/${t.slug}`);
  const urls = [...staticPaths, ...categoryPaths, ...toolPaths];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${baseUrl}${u}</loc>
    <changefreq>${u === '/' ? 'daily' : 'weekly'}</changefreq>
    <priority>${u === '/' ? '1.0' : '0.8'}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.send(xml);
});

app.get('/robots.txt', (_req, res) => {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.send(`User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: https://filetivo.in/sitemap.xml\n`);
});

app.use('/api/auth', authRoutes);
app.use('/api/tools', toolsRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api', conversionRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
