<?php
declare(strict_types=1);
require_once __DIR__ . '/api/config.php';
header('Content-Type: application/xml; charset=utf-8');
$base = rtrim(envValue('PUBLIC_SITE_URL') ?: '', '/');
if (!$base || !filter_var($base, FILTER_VALIDATE_URL)) { http_response_code(503); exit; }
$products = db()->query('SELECT slug, updated_at FROM products WHERE is_active = 1')->fetchAll();
$categories = db()->query('SELECT slug, updated_at FROM categories WHERE is_active = 1')->fetchAll();
echo '<?xml version="1.0" encoding="UTF-8"?>';
echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
echo '<url><loc>' . htmlspecialchars($base . '/', ENT_XML1) . '</loc></url>';
foreach ($categories as $item) echo '<url><loc>' . htmlspecialchars($base . '/categories/' . rawurlencode($item['slug']), ENT_XML1) . '</loc><lastmod>' . gmdate('Y-m-d', strtotime($item['updated_at'])) . '</lastmod></url>';
foreach ($products as $item) echo '<url><loc>' . htmlspecialchars($base . '/products/' . rawurlencode($item['slug']), ENT_XML1) . '</loc><lastmod>' . gmdate('Y-m-d', strtotime($item['updated_at'])) . '</lastmod></url>';
echo '</urlset>';
