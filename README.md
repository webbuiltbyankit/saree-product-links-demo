# Saree House demo

A responsive saree storefront and admin demo built with Next.js. It supports browser-local product management, image previews, stable product links, WhatsApp enquiries, and JSON backup/restore. There is no checkout or order system.

## Routes

- `/` — storefront, featured products, search, categories, and price filters
- `/products/<slug>` — product details, specifications, related products, and sharing
- `/admin/login` — server-verified admin sign-in
- `/admin` — dashboard
- `/admin/products` — product CRUD and product-specific sharing
- `/admin/categories` — category management
- `/admin/settings` — WhatsApp and Instagram details
- `/admin/backup` — JSON export and restore
- `/admin/social-links` — published product link list

## Local development and demo admin

Requirements: Node.js 20.9 or newer and npm.

```bash
npm ci
cp .env.example .env.local
```

Set `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `SESSION_SECRET` in `.env.local`. These are server-only login credentials; do not commit them. Generate a session secret with `openssl rand -base64 32`. The password must be at least 12 characters. Start the app with:

```bash
npm run dev
```

Sign in at `http://localhost:3000/admin/login` using the values you set. Admin sessions use an HTTP-only, signed cookie. Login attempt throttling is in-memory and best-effort; it is not a substitute for production identity management or distributed rate limiting. This demo login does not make browser-local catalogue data secure against a user who controls the browser.

## Demo storage and product URLs

- The five starter products and their SVG artwork are included in `lib/products.ts` and `public/images/`.
- Existing starter artwork is preserved. Product records from any previous hosted database or image service are not imported by this browser-local version; they are not deleted from those services. Export or otherwise back up any live records before switching deployments.
- New products, edits, categories, settings, and resized image data URLs are stored in the current browser's `localStorage`.
- Uploaded JPG, PNG, or WebP images (up to 5 MB each) are resized and encoded locally. Browser storage limits vary; if storage fills, the app reports the error.
- Use **Backup / Restore** to download and restore the complete catalogue, including embedded images and reserved product slugs. Keep backups securely; the JSON includes all saved product data.
- IDs and slugs are checked for duplicates. A product keeps its slug when edited; deleted slugs stay reserved in that browser's saved catalogue.
- Copy, native share, and WhatsApp links include product-specific information. WhatsApp messages are enquiries only; no order is submitted and no payment is taken.

This is not shared product hosting. A new product URL only resolves in the browser that has its local catalogue data (or after importing the same backup). Vercel cannot write permanent data to its deployment filesystem, and `localStorage` is not synchronized to other devices. Starter products are available to all visitors; browser-created products are not. Direct product routes still support refresh, but a custom product opened on another device appears unavailable.

Because custom product data is only available after browser hydration, product-specific search-engine and social preview metadata cannot be guaranteed to crawlers or other devices. A production shared catalogue needs server-readable product storage to generate reliable metadata.

For production, shared product links and cross-device administration require a trusted server API plus durable shared storage (for example a database and object storage), or a Git-backed content workflow that commits product changes. Production also needs a proper identity provider or hardened server authentication and distributed rate limiting. Neither is included in this demo by design.

## GitHub → Vercel

The project can be built and deployed from the existing repository without a database or image-hosting account. Import `webbuiltbyankit/saree-product-links-demo` in Vercel; do not create a replacement repository. Configure `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `SESSION_SECRET` in Vercel Project Settings for each deployment scope. Keep all three out of Git. The app is not deployed by this project.

Next.js App Router routes handle direct navigation and refresh on Vercel. No `vercel.json` rewrite, database, third-party image host, or writable runtime filesystem is required.

## Validation

```bash
npm run typecheck
npm test
npm run build
```

## Push changes to the existing repository

After reviewing the changes:

```bash
git add .
git commit -m "Update Saree House browser-local demo"
git push origin <your-branch>
```
