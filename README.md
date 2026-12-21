# Saree House

A responsive saree catalogue with public product pages and a private admin area on the same website. Admins can add, edit, publish, unpublish, and remove products, upload images, and copy or share stable product links. Product questions and orders are sent to WhatsApp; there is no payment checkout.

## Routes

- `/` — public catalogue, featured products, categories, and contact links
- `/products/<slug>` — public, shareable product page
- `/admin/login` — admin sign-in
- `/admin/products` — private product management
- `/admin/social-links` — copy and open published product links

## Local development

Requirements: Node.js 20.9 or newer and npm.

```bash
npm ci
cp .env.example .env.local
```

Set `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `SESSION_SECRET` in `.env.local` before signing in. Generate a session secret with:

```bash
openssl rand -base64 32
```

For local-only browsing, leave `DATABASE_URL` empty; the app uses the ignored SQLite file `data/products.sqlite` and seeds five example products. For image upload locally, configure Cloudinary as described below. To exercise the same database as production, use a Neon connection string in `DATABASE_URL`.

```bash
npm run dev
```

The local admin is at `http://localhost:3000/admin/login`. There are no built-in demo credentials.

## Neon and Cloudinary setup

1. Create a PostgreSQL database on Neon and copy its connection string. Use the pooled connection string for Vercel deployments.
2. Create a Cloudinary account and copy its cloud name, API key, and API secret.
3. Configure these environment variables locally or in the Vercel project:

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes in production | Neon PostgreSQL connection string |
| `ADMIN_EMAIL` | Yes | Admin sign-in email |
| `ADMIN_PASSWORD` | Yes | Unique, strong admin password |
| `SESSION_SECRET` | Yes | Random secret used to sign 12-hour admin sessions |
| `CLOUDINARY_CLOUD_NAME` | Yes for image uploads | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Yes for image uploads | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Yes for image uploads | Server-only Cloudinary API secret |
| `SITE_URL` | Recommended | Canonical public origin, e.g. `https://your-project.vercel.app` |
| `WHATSAPP_NUMBER` | Optional | Shop number with country code, digits only |
| `INSTAGRAM_URL` | Optional | Public Instagram profile URL for the footer |

Image selection supports gallery and camera inputs on compatible phones. The admin asks the server for a short-lived signed upload authorization; the browser sends the image directly to Cloudinary. The Cloudinary API secret is never returned to the browser. JPG, PNG, and WebP files up to 5 MB are accepted.

PostgreSQL tables are initialized on first use. Five sample products are inserted only when the hosted database is empty. Product slugs are unique and remain reserved after deletion.

## Preserve and migrate existing SQLite data

The migration command opens the existing SQLite file read-only, copies product records to Neon, and uploads existing `/uploads/...` images to Cloudinary. It does not delete or modify the source database. Before migrating, make a separate backup of `data/products.sqlite` and its matching files in `public/uploads/`.

1. Set `DATABASE_URL` and all three Cloudinary variables in `.env.local`.
2. Run the migration once from the project root:

   ```bash
   npm run migrate:sqlite
   ```

   To migrate a different SQLite file, pass its path:

   ```bash
   npm run migrate:sqlite -- /absolute/path/to/products.sqlite
   ```

The target database is initialized automatically. Migration failure leaves the SQLite source untouched; any images already uploaded during a failed run remain in Cloudinary and can be removed from its media library.

## Product links, sharing, and ordering

Each product receives a permanent, unique slug on creation. Editing its name does not change the URL; deleting a product makes its page unavailable, and the deleted slug is not reused. Published product pages support copying the URL, native share sheets where available, and WhatsApp sharing. Instagram captions generally do not make URLs clickable, so use the copied URL in an Instagram bio or Story link sticker.

The **Order on WhatsApp** link includes the product name, INR price, and exact product URL. If `WHATSAPP_NUMBER` is set, it opens a conversation with that number; otherwise, WhatsApp lets the customer select a recipient. No online payment or checkout is implemented.

## Deploy automatically from GitHub to Vercel

GitHub remains the source repository and deployment trigger. Vercel runs the Next.js server; Neon stores product records and Cloudinary stores uploaded images. The app does not write permanent data to Vercel's filesystem.

1. In Vercel, import the existing repository: `webbuiltbyankit/saree-product-links-demo`.
2. Add the environment variables above in Vercel Project Settings. Keep the Cloudinary API secret, database URL, password, and session secret server-side; never add them to Git.
3. Deploy the connected repository. Vercel builds the app from Git and automatically deploys pushes to the configured production branch. Configure Preview and Production environment scopes intentionally.
4. Open the Vercel domain and sign in at `/admin/login`. Product URLs use `SITE_URL`; if omitted on Vercel, the Vercel project domain is used.

No separate admin website, ZIP upload, or manual Vercel file upload is used.

## Checks

```bash
npm run typecheck
npm test
npm run build
```

Live Neon and Cloudinary operations require credentials from those services. Set them in a secure environment before testing production uploads and persistence.

## Push to the existing GitHub repository

After reviewing the diff and setting up the required service accounts:

```bash
git add .
git commit -m "Build production-ready Saree House catalogue"
git push origin <your-branch>
```

Pushing the configured production branch triggers the connected Vercel deployment.
