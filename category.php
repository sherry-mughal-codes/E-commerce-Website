<?php
declare(strict_types=1);
require_once __DIR__ . '/api/config.php';
function e(?string $value): string { return htmlspecialchars($value ?? '', ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
$slug = trim((string)($_GET['slug'] ?? ''));
$stmt = db()->prepare('SELECT id, name, slug, description FROM categories WHERE slug = ? AND is_active = 1 LIMIT 1');
$stmt->execute([$slug]);
$category = $stmt->fetch();
if (!$category) { http_response_code(404); $products = []; }
else {
    $items = db()->prepare('SELECT name, slug, price, image_url FROM products WHERE category_id = ? AND is_active = 1 ORDER BY created_at DESC LIMIT 100');
    $items->execute([$category['id']]);
    $products = $items->fetchAll();
}
$name = $category['name'] ?? 'Category not found';
$description = trim((string)($category['description'] ?? '')) ?: 'Explore watches from our considered collection.';
$base = rtrim(envValue('PUBLIC_SITE_URL') ?: '', '/');
$canonical = $base . '/categories/' . rawurlencode($slug);
$siteName = storeSetting('store_name', 'Timepieces');
$currency = storeSetting('currency', 'PKR');
?>
<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title><?= e($name) ?> | <?= e($siteName) ?></title><meta name="description" content="<?= e(textExcerpt($description, 0, 155)) ?>"><link rel="canonical" href="<?= e($canonical) ?>"><style>body{margin:0;color:#201e1a;font:15px Arial,sans-serif}header,main,footer{max-width:1200px;margin:auto;padding:24px}header{border-bottom:1px solid #e8e3da}a{color:#8d5d1e;text-decoration:none}.brand{font-weight:bold;letter-spacing:.14em}h1{font-size:38px}.intro{color:#77736c;line-height:1.7}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:20px;margin-top:32px}.card{color:#201e1a}.photo{height:260px;background:#faf7f1;display:grid;place-items:center}.photo img{width:100%;height:100%;object-fit:cover}.card h2{font-size:16px;font-weight:500}.price{font-weight:bold}@media(max-width:800px){.grid{grid-template-columns:repeat(2,1fr)}.photo{height:210px}}</style></head><body><header><a class="brand" href="/"><?= e($siteName) ?></a></header><main><p><a href="/">Home</a> / <?= e($name) ?></p><h1><?= e($name) ?></h1><p class="intro"><?= e($description) ?></p><div class="grid"><?php foreach ($products as $product): ?><a class="card" href="/products/<?= rawurlencode($product['slug']) ?>"><div class="photo"><?php if ($product['image_url']): ?><img src="<?= e($product['image_url']) ?>" alt="<?= e($product['name']) ?>" loading="lazy"><?php else: ?>Product image<?php endif ?></div><h2><?= e($product['name']) ?></h2><span class="price"><?= e($currency) ?> <?= e(number_format((float)$product['price'], 2)) ?></span></a><?php endforeach ?></div><?php if (!$products): ?><p>No products are available in this category yet.</p><?php endif ?></main><footer><a href="/"><?= e($siteName) ?></a></footer><meta name="store-api-base" content="/api"><script src="/analytics-consent.js" defer></script></body></html>
