# Watch store

Next.js static storefront, PHP 8.3 API and MySQL 8.4. The local development stack runs in Docker Compose.

## Local development

1. Copy `.env.example` to `.env` and set two different long random database passwords plus an independent one-time admin bootstrap secret.
2. Run `docker compose up --build`.
3. Open `http://localhost:3000`.

Local password reset emails are captured in Mailpit at `http://localhost:8025`.

The MySQL database is initialized from `database/schema.sql` the first time its volume is created. Keep `.env` private. A database volume is persistent and is not deleted by `docker compose down`.

## Shared hosting deployment

The target account supports PHP but not the Next.js Node runtime or Docker. Build the static Next.js output inside Docker with `docker compose run --rm -e NEXT_PUBLIC_API_BASE_URL=/api -e NEXT_PUBLIC_SITE_URL=https://your-domain.example web npm run build`; Next writes the deployable storefront to `out/`. Upload the contents of `out/`, the root `.htaccess`, `api/`, `uploads/.htaccess`, `product.php`, `category.php`, `sitemap.php`, and `robots.php` to the PHP hosting account. Create the MySQL database and import `database/schema.sql`.

Keep production secrets in a PHP file one directory above `public_html`, named `store-private-config.php`. It must return an array with the database, site URL, origin, upload path, admin bootstrap, and SMTP settings. For example:

```php
<?php
return [
    'DB_HOST' => 'localhost',
    'DB_NAME' => 'hosting_account_watch_store',
    'DB_USER' => 'hosting_account_store_user',
    'DB_PASSWORD' => 'use-a-unique-long-secret',
    'PUBLIC_SITE_URL' => 'https://your-domain.example',
    'WEB_ORIGIN' => 'https://your-domain.example',
    'UPLOADS_DIR' => '/home/hosting_account/public_html/uploads',
    'UPLOADS_PUBLIC_BASE_URL' => '/uploads',
    'ADMIN_BOOTSTRAP_SECRET' => 'use-a-separate-random-one-time-secret',
    'MAIL_FROM_ADDRESS' => 'store@your-domain.example',
    'MAIL_FROM_NAME' => 'Your Store',
    'SMTP_HOST' => 'mail.your-provider.example',
    'SMTP_PORT' => '587',
    'SMTP_SECURITY' => 'tls',
    'SMTP_USERNAME' => 'store@your-domain.example',
    'SMTP_PASSWORD' => 'your-mailbox-secret',
];
```

Change the host-specific paths and values to match your hosting control panel. After uploading, open Search Console, verify your domain (DNS verification is independent of the app), and submit `https://your-domain.example/sitemap.xml`.

PHP dynamically renders `/products/{slug}` and `/categories/{slug}` for current product/category SEO data. The exported Next.js homepage reads its catalogue and banners from the same-origin PHP API. PHP-only hosting cannot run the Docker containers, so Docker is used to keep development and static builds portable; production PHP/MySQL runs on the shared host.

Before launch, configure HTTPS, SMTP host/port/TLS credentials and sender address, the public site URL, payment instructions and WhatsApp number, and run the one-time admin setup endpoint with a random bootstrap secret. Remove that secret immediately after the owner account is created. Make `uploads/` writable by PHP and set the hosting PHP upload limit to at least 9 MB.
