# Kunal Pratap Singh — Portfolio (`https://kunalpratapsingh.com`)

An editorial 3-phase portfolio engineered with **Vite + TypeScript + Three.js + OGL + GSAP + Lenis**, featuring a real-time **Rigged 3D Human Hand behind a Full-Screen Water Displacement & Frosted Glass Shader**, pure optical smoked glassmorphism, interactive `ElasticMesh`, 3D Drawing Book & `.glb` Viewer, and strict access gating for Edition 03 — configured for production on **Cloudflare Pages**.

---

## Architecture

- **Phase 01 (`/` — The Person)**: Identity, narrative, working approach, capabilities, 33-tool brand marquee, education, and direct contact.
- **Phase 02 (`/business` — The Architect)**: CRM software, Frontend UI systems, Full Websites, Landing Pages, interactive `SCALE.` tactile canvas, 3D Page-Flipping Drawing Book (`13` plates), interactive Three.js `.glb` Model Viewer (`6` models), published writing, testimonials, and verified chronology.
- **Phase 03 (`/vision` — The Unfiltered)**: Protected behind a mandatory Legal Confidentiality & NDA Consent agreement + Identity Verification + Owner Approval access code gate.

---

## Local Development

```bash
npm install
npm run dev
```

Build and preview locally:

```bash
npm run build
npm run preview
```

---

## Cloudflare Pages Production Setup (`kunalpratapsingh.com`)

### 1. Dashboard Build Settings (Git Integration)
- **Framework preset**: `Vite` (or `None`)
- **Build command**: `npm run build`
- **Build output directory**: `dist`
- **Node.js version**: Pinned to `22` via `.node-version` and `>=20.19.0` in `package.json`

### 2. Custom Domain & DNS (`kunalpratapsingh.com`)
1. In Cloudflare Pages → **Custom domains**, add `kunalpratapsingh.com` and `www.kunalpratapsingh.com`.
2. Ensure Cloudflare DNS (`CNAME` apex/www → `kunal-portfolio.pages.dev`) has **Proxy status: Proxied (orange cloud)** and **SSL/TLS mode: Full (strict)** with **Always Use HTTPS** enabled.
3. `public/_redirects` automatically 301-redirects `www.kunalpratapsingh.com/*` → `kunalpratapsingh.com/:splat` and routes SPA paths cleanly.

### 3. Included Edge & SEO Files
- `wrangler.toml`: Cloudflare Pages configuration + D1 binding template.
- `public/_headers`: Security headers (`HSTS`, `COOP`, `Permissions-Policy`, `X-Frame-Options`, `nosniff`), immutable caching on `/assets/*` and `/models/*`, zero-stale HTML caching, and `noindex, nofollow` + `no-store` on `/kps-vault-cmd-9x7q`.
- `public/_redirects`: Canonical `www` → apex 301 redirect, legacy route aliases, and `/* /index.html 200` SPA fallback.
- `public/sitemap.xml` & `public/robots.txt`: Production sitemap & crawler directives for `https://kunalpratapsingh.com`.
- `public/site.webmanifest`: Standalone web app manifest.
- `.github/workflows/deploy.yml`: Automated GitHub Actions deployment via `cloudflare/wrangler-action@v3`.

### 4. Manual Wrangler CLI Deploy

```bash
npm run deploy:cf
```

### 5. Connected Cloudflare D1 (`portfolio-data`)
`wrangler.toml` is already bound to D1 database **`portfolio-data`** (`7643b81c-3c6c-41d7-83c9-8453280e854b`). Apply `db/schema.sql`:

```bash
npx wrangler d1 execute portfolio-data --remote --file=db/schema.sql
```

When deploying Cloudflare Pages Functions backed by D1, set `VITE_VAULT_API_URL` to your API endpoint.
