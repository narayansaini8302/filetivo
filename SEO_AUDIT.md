# SEO, Performance, and Backend Audit

## Status

The changes described below are implemented and validated locally. Check Vercel and Render to confirm deployment status; production observations refer to the version live before this changeset.

## Summary

The site already had build-time rendered route pages, canonical metadata, structured data, a sitemap, and robots.txt. The audit found the main SEO gaps were overly long generated titles and descriptions, an empty category exposed to indexing, missing social preview images, and unnecessary client JavaScript loaded before route-specific content. These have been addressed and verified against the generated build.

The backend's main remaining production risk is durability: MongoDB failure silently permits an in-memory metadata fallback, while uploads and outputs are stored on local disk. A successful health response therefore does not guarantee durable conversion jobs or files.

## Changes made

- Shortened generated tool/category titles and descriptions and refocused the homepage title and description on file conversion.
- Added a 1200x630 social preview image and Open Graph/Twitter metadata to page templates.
- Added breadcrumb structured data to static pages and removed `FAQPage` structured data, which is not appropriate for this site's rich-result eligibility.
- Marked the Presentation category `noindex` while it has no available tools; excluded it from both generated and API sitemaps.
- Kept a synchronous route tree for server rendering while lazy-loading client routes, so route splitting does not replace prerendered content with loading fallbacks.
- Added `X-Robots-Tag: noindex, nofollow, noarchive` to temporary conversion downloads.
- Added permanent Vercel redirects for `www.filetivo.in` and the old `filetive.vercel.app` hostname to `https://filetivo.in`.
- Added the known frontend origins to the Render blueprint's `CLIENT_URL`.
- Disclosed Vercel Speed Insights in the Privacy Policy and documented backend storage/queue limitations in the README.

Key implementation files include [SEO.jsx](client/src/seo/SEO.jsx), [structuredData.js](client/src/seo/structuredData.js), [routeDefinitions.js](client/src/routes/routeDefinitions.js), [AppRoutes.jsx](client/src/routes/AppRoutes.jsx), [AppRoutesServer.jsx](client/src/routes/AppRoutesServer.jsx), [prerender.mjs](client/scripts/prerender.mjs), [vercel.json](client/vercel.json), [render.yaml](render.yaml), and [app.js](server/src/app.js).

## Validation results

### Generated SEO output

- Build generated **71 prerendered route pages** and a sitemap containing **70 URLs**.
- The only noindex route is `/presentation-tools`; it is not in the sitemap.
- All 71 pages have a canonical URL, exactly one H1, Open Graph and Twitter image metadata, and valid JSON-LD.
- Titles and descriptions are unique across generated routes. All titles are at most 60 characters; all descriptions are at most 160 characters.
- No generated route contains `FAQPage` structured data.
- The sitemap's 70 URLs include the 7 static pages, active categories, and 56 available tool pages. The registry has 66 tools in total; 10 are marked planned.

### Performance and accessibility

- The client entry chunk is **258.77 KB (81.03 KB gzip)**. The prior local build output was **401.32 KB (128.04 KB gzip)**, a 35.5% reduction in entry size and 36.7% in gzip size after route splitting. Route-specific chunks are emitted separately.
- The existing logo optimization reduced the logo from **60,665 bytes** to **14,168 bytes** (about 76.6%). Google Fonts are loaded non-blockingly, and muted text contrast was adjusted.
- The earlier 390px viewport check found no horizontal overflow, one H1, and no image missing alt text.
- The supplied PageSpeed screenshots identified render-blocking requests (estimated 730 ms), image savings (~59 KiB), unused JavaScript (~63 KiB), and a desktop contrast warning. A post-change PageSpeed score was **not** measured: the PSI endpoint returned HTTP 429. Do not treat the bundle-size reduction as a Lighthouse score or field-data result.

### Commands and smoke checks

- `npm run build` — passed; generated 71 prerendered routes.
- `npm run test:client` — passed; 7 tests.
- `npm run test:server` — passed; 17 tests, including real conversion flows.
- `client/vercel.json` parsed as valid JSON; `git diff --check` passed.
- Before this changeset is deployed, sampled live pages (`/`, `/about`, `/word-to-pdf`, `/presentation-tools`) returned route-specific titles and canonicals. The new redirects and metadata still require post-deployment checks.

## Remaining findings and recommended priority

| Priority | Finding | Recommended action |
| --- | --- | --- |
| High | MongoDB connection failure falls back to in-memory records, while `/api/health` can still return HTTP 200 with `database: "fallback"`. Records and job state can disappear on restart. | Fix Atlas connectivity/credentials and verify `/api/health` reports `database: "connected"` before relying on production conversions. Consider making production health checks fail when persistence is unavailable. |
| High | Uploads and converted outputs use the backend's local filesystem. Render's filesystem is ephemeral without a persistent disk; separate API and worker instances do not share local files. `STORAGE_PROVIDER=s3` settings currently have no S3 implementation. | Use durable shared object storage before multi-instance or separate API/worker deployments. A Render disk only addresses persistence for the service it is attached to; it does not provide shared storage across services. |
| High | `render.yaml` does not configure Redis. Without `REDIS_URL`, conversion jobs use an in-process queue; the standalone worker requires Redis. | Configure Redis on both API and worker services for production queueing, and use shared file storage as well. |
| Medium | The contact form currently only changes local UI state and displays "Message Received"; it does not send or persist the message. | Connect it to an approved email/API provider or change the success copy so it does not promise receipt. A destination/provider must be selected first. |
| Medium | Upload limits are 50 MiB per file and 20 files per request (up to 1,000 MiB in a multipart request before overhead). Conversion engines read whole files into memory, and queue concurrency is 3 locally / 4 in the standalone worker. | Add an aggregate request-size limit and load-test memory use against the target Render instance size. |
| Medium | The conversion timeout races the conversion promise but does not cancel the underlying work; a timed-out native/media conversion may continue consuming resources. | Add process cancellation/termination in conversion services and clean up any partial outputs after timeout. |
| Medium | The Render dashboard can override the blueprint's CORS value. | Ensure `CLIENT_URL` in the active Render environment includes every deployed frontend origin, then test upload preflight from the canonical site. |
| Follow-up | Earlier dependency installation reported 1 moderate and 2 critical advisories; no dependency upgrades were made as part of this audit. | Review the current lockfile advisories and apply compatible updates in a separate tested change. |

## Post-deployment checklist

1. Deploy the Vercel and Render changes; confirm `www.filetivo.in` and `filetive.vercel.app` permanently redirect to the apex domain.
2. Verify `/sitemap.xml`, `/robots.txt`, `/presentation-tools` (`noindex`), a tool page, and an unknown path return the expected content/status.
3. Check Render's `/api/health` reports a connected database; verify `CLIENT_URL` and run an upload/conversion from the canonical frontend origin.
4. Configure durable file storage and Redis before relying on production jobs across restarts or instances.
5. Re-run PageSpeed Insights and accessibility checks after deployment, then submit the sitemap and inspect representative URLs in Google Search Console and Bing Webmaster Tools.
