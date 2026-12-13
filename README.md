# Filetivo — Every File. Every Format. One Place.

Production-ready online file conversion and utility platform hosted at `https://filetivo.in`.

## Architecture

- **Frontend (`client/`)**: React 18, Vite, Tailwind CSS, React Router, Axios, React Hook Form, Lucide React, and `react-helmet-async` with build-time SSR prerendering (`scripts/prerender.mjs`) generating static crawlable HTML for all 71 public routes plus `dist/sitemap.xml` and `dist/robots.txt`.
- **Backend (`server/`)**: Node.js, Express.js, Mongoose (MongoDB), Multer, Zod validation, Helmet, CORS, rate limiting, `file-type` magic-byte signature validation, and BullMQ/Redis job queueing (with an in-process concurrency-limited fallback for local development).
- **Conversion Engines**:
  - **PDF**: `pdf-lib`, `pdfjs-dist`, `@napi-rs/canvas`, `pdfkit`, `docx`, `mammoth`
  - **Images**: `sharp` (JPG, PNG, WebP, AVIF, TIFF, SVG-to-PNG, resize, crop, rotate, compress, image-to-PDF)
  - **Documents**: `mammoth`, `pdfkit`
  - **Spreadsheets**: `xlsx` (SheetJS), `pdfkit`
  - **Audio & Video**: `fluent-ffmpeg` + `ffmpeg-static`
  - **Archives**: `archiver`, `adm-zip`, `tar`

> **Transparency on Planned Tools**: Tools requiring external headless LibreOffice (`soffice`) or `qpdf` binaries (such as `protect-pdf`, `unlock-pdf`, `docx-to-doc`, `rtf-to-pdf`, `ppt-to-pdf`, `pptx-to-pdf`, `pdf-to-pptx`, `pptx-to-images`, `pdf-to-excel`, and `png-to-svg`) are marked `available: false` (Planned) in the centralized registry so no fake conversions are ever shown.

> **PDF to Word formatting**: Text-based PDFs are converted into editable DOCX paragraphs with their detected font family, size, bold/italic styling, page dimensions, and approximate text positioning. Complex columns, tables, graphics, unavailable fonts, and scanned/image-only pages may need manual correction or OCR.

---

## Local Development

### 1. Install Dependencies

```bash
npm --prefix server install
npm --prefix client install
```

### 2. Configure Environment Variables

Copy the example files:

- `server/.env.example` → `server/.env`
- `client/.env.example` → `client/.env`

**Backend (`server/.env`)**:
- `PORT=5000`
- `NODE_ENV=development`
- `MONGODB_URI=mongodb://127.0.0.1:27017/filetivo`
- `JWT_SECRET=<at-least-16-chars>`
- `CLIENT_URL=http://localhost:5173`
- `REDIS_URL=` (optional; leave empty for in-process dev queue, set `redis://...` in production for BullMQ)
- `STORAGE_PROVIDER=local`
- `MAX_FILE_SIZE=52428800` (50 MB)
- `FILE_RETENTION_MINUTES=30`

**Frontend (`client/.env`)**:
- `VITE_API_BASE_URL=http://localhost:5000/api`
- `VITE_SITE_URL=https://filetivo.in`

### 3. Run Development Servers

```bash
# Terminal 1: API Server
npm --prefix server run dev

# Terminal 2: Frontend Vite Dev Server
npm --prefix client run dev
```

### 4. Run Standalone BullMQ Worker (Production / Redis Mode)

When `REDIS_URL` is configured:

```bash
npm --prefix server run worker
```

---

## Testing & Verification

```bash
# Run backend API & real conversion tests
npm --prefix server test

# Run frontend component & validation tests
npm --prefix client test

# Build production client + SSR prerender + sitemap.xml
npm --prefix client run build
```

---

## Production Deployment

1. **Database**: Provision a MongoDB Atlas cluster and set `MONGODB_URI`. TTL indexes on `FileRecord` and `ConversionJob` automatically expire metadata records.
2. **Redis Queue**: Provision a managed Redis instance (Upstash/Railway/Redis Cloud) and set `REDIS_URL` on both the API server and worker service. Without it, jobs use a process-local queue and are not durable across restarts.
3. **Backend API & Worker (Railway or Render)**:
   - API Start Command: `npm --prefix server start`
   - Worker Start Command: `npm --prefix server run worker`
   - Health Check Path: `/api/health`
4. **Frontend (Vercel)**:
   - Root Directory: `client`
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Set `VITE_API_BASE_URL` to your deployed backend URL (e.g., `https://api.filetivo.in/api`).

On frontend load, the client requests the backend health endpoint. This wakes a Render service that has idled due to inactivity; the first request can take time while Render starts it. A webpage cannot start a backend process that is stopped or suspended manually.

**Storage and database limitations:** The backend currently stores uploaded and converted file bytes on the server's local filesystem. The `STORAGE_PROVIDER=s3` environment options are not connected to an S3 adapter. Render's local filesystem is ephemeral unless a persistent disk is configured, and local files are not shared between separate API and worker services. MongoDB connection failure also enables an in-memory metadata fallback; check `/api/health` and require `database: "connected"` for reliable production operation. Use shared object storage before scaling across instances or separating the worker.

---

## Google Search Console Readiness Checklist

1. Verify domain ownership of `https://filetivo.in` in Google Search Console (DNS TXT record).
2. Submit `https://filetivo.in/sitemap.xml`.
3. Verify `https://filetivo.in/robots.txt` is accessible and does not block CSS/JS assets.
4. Use URL Inspection on key service pages (e.g., `/pdf-to-word`, `/jpg-to-png`, `/merge-pdf`, `/mp4-to-mp3`) to confirm crawlable prerendered HTML, canonical tags, and JSON-LD structured data.
5. Request indexing for priority published pages and monitor Indexing, Crawl Errors, Core Web Vitals, and Search Performance reports.
