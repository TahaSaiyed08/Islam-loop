# Deploying The Roadmap (Vercel & Static Hosts)

The site needs no database, no login service, and no build step beyond `pnpm build` (or `pnpm build:static` for static hosts). Both `.next/` and static `out/` outputs are upload-ready; **no live deployment is pushed automatically**.

## Deploying to Vercel

1. **Import the repository.** In Vercel, choose *Add New… → Project* and select `TahaSaiyed08/Islam-loop` (or your fork/mirror).
2. **Project settings.**
   - Framework Preset: `Next.js` (auto-detected)
   - Install Command: `pnpm install`
   - Build Command: `pnpm build`
   - Output Directory: default (`.next/`)
   - Node.js Version: `22.x` or newer
3. **Production branch.** Deploy from `main`.
4. **Site URL (recommended).** Optionally set `NEXT_PUBLIC_SITE_URL` to your production origin (for example `https://roadmap.example.org`) so `sitemap.xml`, `robots.txt`, canonical links, Open Graph URLs, and JSON-LD use that exact domain. If unset on Vercel, `lib/site.ts` automatically falls back to `https://${VERCEL_PROJECT_PRODUCTION_URL}` and then `http://localhost:3000` locally.
5. **Security headers.** Normal Next.js builds automatically attach `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY` (in production), and `Permissions-Policy: camera=(), microphone=(), geolocation=()` via `next.config.ts`.
6. **Deploy.** Click *Deploy*, then configure any custom domain under *Settings → Domains*.

## Static export (`out/`) for static hosts

Run the static export build when deploying without a Node.js server:

```bash
DEPLOY_TARGET=static NEXT_PUBLIC_SITE_URL=https://example.org pnpm build
# or using the npm script:
NEXT_PUBLIC_SITE_URL=https://example.org pnpm build:static

# To serve under a repository or path prefix (for example https://example.org/roadmap/):
DEPLOY_TARGET=static BASE_PATH=/roadmap NEXT_PUBLIC_SITE_URL=https://example.org pnpm build
```

When `DEPLOY_TARGET=static` is set, `next.config.ts` enables `output: "export"`, `trailingSlash: true`, and optional `basePath`, while `lib/site.ts` aligns `sitemap.xml`, `robots.txt`, `manifest.webmanifest`, canonical links, Open Graph URLs, and JSON-LD to match. Pages are emitted as `<route>/index.html` directories so static hosts serve `/learn/`, `/review/`, `/glossary/`, `/lesson/1.1.1/`, etc. without SPA fallback rewrites.

### Host-specific upload instructions

- **GitHub Pages**
  - For a project site (`https://<user>.github.io/<repo>/`), build with `DEPLOY_TARGET=static BASE_PATH=/<repo> NEXT_PUBLIC_SITE_URL=https://<user>.github.io pnpm build`.
  - Include an empty `.nojekyll` file in `out/` if publishing via branch upload, or upload `out/` with GitHub Actions `actions/upload-pages-artifact` + `actions/deploy-pages`.
- **Cloudflare Pages**
  - In dashboard builds: Build command `DEPLOY_TARGET=static NEXT_PUBLIC_SITE_URL=https://<your-domain> pnpm build`, Build output directory `out`.
  - Or upload directly from the terminal after building: `npx wrangler pages deploy out`.
- **Netlify**
  - Build command `DEPLOY_TARGET=static NEXT_PUBLIC_SITE_URL=https://<your-domain> pnpm build`, Publish directory `out` (or drag and drop `out/` in the Netlify dashboard).
- **S3 / CloudFront / Nginx / Apache**
  - Sync or copy the contents of `out/` to your web root (preserving directory structure and `index.html` files).
  - Ensure your server/CDN resolves directory requests (`/learn/`) to `index.html`.
  - **Important static-host header note:** Static exports do not run `next.config.ts`'s `headers()` function. If you want security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`) on a static host, configure them in your CDN/host config (such as a `_headers` file on Cloudflare Pages/Netlify or CloudFront Response Headers Policy).

## Before you go live

Run the full pre-upload verification gate locally before uploading `.next/` or `out/`:

```bash
pnpm verify        # Confirms all visible quotes match verbatim (docs/verify-report.md)
pnpm lint          # ESLint + TypeScript typecheck
pnpm test          # Vitest unit tests (schema, banned terms, SRS review, glossary, site helpers)
pnpm build         # Normal production build (.next/)
pnpm test:e2e      # Playwright + axe WCAG 2 A/AA suite (runs against normal .next/ via pnpm start on port 3100)
pnpm build:static  # Static export build (out/) — overwrites .next/ in output: "export" mode; re-run `pnpm build` before running `pnpm test:e2e` again
```

Also remember:

- Today **109 lessons** across **14 tiers** are live (`PREVIEW`), and **69** remain hidden `DRAFT` (`0` `APPROVED`). Only `PREVIEW` and `APPROVED` lessons are emitted into the app and `sitemap.xml`.
- Set a lesson's `status` to `APPROVED` by hand in `content/tier-*.json` only after reviewing it against its primary source.
- Never commit `.env*` secrets or `.cache/` files (both are gitignored).

## Adding accounts or a database later

All progress goes through the `ProgressStore` interface in `lib/progress.ts`, wrapped by `store/use-progress.ts`. To add accounts:

1. Write a second class that implements `ProgressStore` (for example `ServerProgressStore`, calling your API or database). If it needs async calls, make the interface methods return promises and update `store/use-progress.ts`, the only place that calls them.
2. Swap the one line `const backend = new LocalProgressStore()` in `store/use-progress.ts`.
3. Optionally keep `LocalProgressStore` as the signed-out fallback and merge on sign-in.

No component talks to `localStorage` directly, so nothing else changes. When you add a server, remove `output: "export"` usage (static builds cannot run server code) and add any new environment variables in Vercel's project settings.
