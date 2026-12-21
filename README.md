# Saree Website and Product-Link Demo

A small Next.js demonstration with a public product catalogue and a separate, authenticated admin panel. It starts with five sample sarees; administrators can add, edit, publish, unpublish, or remove products without changing code.

## Access links

- Public website: [http://localhost:3000/](http://localhost:3000/)
- Admin panel: [http://localhost:3000/admin](http://localhost:3000/admin)
- Admin login page: [http://localhost:3000/admin/login](http://localhost:3000/admin/login)

The public website is accessible without signing in. The admin route redirects unauthenticated visitors to the login page.
The public homepage also has an **Admin Login** button in the top-right corner; it links to `/admin`.

## Local setup

Requirements: Node.js 20.9 or newer and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

The SQLite database is created and seeded with five initial products automatically on first run at `data/products.sqlite`.

Demo admin credentials:

- Email: `admin@demo.com`
- Password: `admin123`

These are demonstration defaults only. Change `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `SESSION_SECRET` before deployment.

## Initial product URLs

- [Red Banarasi Silk Saree](http://localhost:3000/products/red-banarasi-saree)
- [Blue Kanjivaram Silk Saree](http://localhost:3000/products/blue-kanjivaram-saree)
- [Pink Georgette Saree](http://localhost:3000/products/pink-georgette-saree)
- [Green Chiffon Saree](http://localhost:3000/products/green-chiffon-saree)
- [Yellow Wedding Saree](http://localhost:3000/products/yellow-wedding-saree)

Product slugs are generated uniquely when a product is created and stay unchanged when its name is edited. Deleted slugs remain reserved, so an old link cannot accidentally point to a different saree.

## Admin product management

1. Sign in at `/admin` using the demo credentials.
2. Open **Manage Products**.
3. Use **Add New Product** to enter a name, price, description, category, stock status, publish status, and image. The app creates a unique slug and absolute URL automatically.
4. Use **Edit** to update details, stock, image, or publication status. An unpublished product is hidden from the public catalogue and social-links list.
5. Use **Remove** and confirm the prompt to permanently delete a product. Its old product page returns Product Not Found.

The public catalogue lists published products and paginates at 12 products per page. Admin statistics and product lists are calculated from the database.

## Copy and test product links

1. In the admin navigation, open **Social Media Product Links**.
2. Each published product has its own absolute URL. Click **Copy Link** to copy that product’s URL; the page confirms success or reports clipboard errors.
3. Click **View Product** to open the exact product page in a new tab.
4. Add a new published product and revisit this section; its generated link appears automatically.

Links generated locally use `SITE_URL` (defaults to `http://localhost:3000`). A localhost link is only reachable on the machine running the app; use a deployed public domain for sharing with customers.

## Persistence and images

Product records are stored in SQLite. Uploaded JPG, PNG, and WebP files (up to 5 MB) are written to `public/uploads` and served through a runtime route. For a persistent deployment, mount durable storage for both the SQLite database and `public/uploads`; if the host uses ephemeral/serverless filesystems, use persistent database and object-storage services instead.

## Production and deployment

```bash
npm run build
npm start
```

## GitHub and Vercel

The project is an installable Next.js application, so Vercel is the recommended deployment platform.

1. Create a GitHub repository locally at this folder; do not commit `.env` files or database files.
2. Push the repository and import it into Vercel.
3. Set `SITE_URL` to the final Vercel origin, and set `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SESSION_SECRET`, and `DATABASE_PATH` only in the hosting provider's environment settings.
4. Use a persistent database and uploaded-image storage before enabling real customer use. A Vercel serverless filesystem is not persistent.

Configure these environment variables:

- `SITE_URL`: public origin, such as `https://shop.example.com`
- `ADMIN_EMAIL`: administrator email
- `ADMIN_PASSWORD`: administrator password
- `SESSION_SECRET`: long, random signing secret
- `DATABASE_PATH`: optional path to the persistent SQLite file

The uploaded-image directory currently defaults to `public/uploads`; ensure it is writable and mounted persistently, or adapt it to persistent object storage for the hosting provider. Product Open Graph and Twitter metadata are generated from the database at request time. Public social-preview testing requires a deployed origin and publicly accessible images; it has not been tested on localhost.
