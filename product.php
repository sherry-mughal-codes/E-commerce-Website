<?php
declare(strict_types=1);
require_once __DIR__ . '/api/config.php';
function e(?string $value): string { return htmlspecialchars($value ?? '', ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
$slug = trim((string)($_GET['slug'] ?? ''));
$stmt = db()->prepare(
    'SELECT p.id, p.name, p.slug, p.description, p.price, p.compare_at_price, p.stock_quantity, p.image_url, p.sku,
            c.name AS category_name, c.slug AS category_slug
     FROM products p INNER JOIN categories c ON c.id = p.category_id
     WHERE p.slug = ? AND p.is_active = 1 AND c.is_active = 1 LIMIT 1'
);
$stmt->execute([$slug]);
$product = $stmt->fetch();
if (!$product) { http_response_code(404); $title = 'Watch not found'; }
else $title = $product['name'];
$base = rtrim(envValue('PUBLIC_SITE_URL') ?: '', '/');
$canonical = $base . '/products/' . rawurlencode($slug);
$siteName = storeSetting('store_name', 'Timepieces');
$currency = storeSetting('currency', 'PKR');
$description = trim((string)($product['description'] ?? '')) ?: 'Discover this watch from our considered collection of timepieces.';
$jsonLd = $product ? [
    '@context' => 'https://schema.org', '@type' => 'Product', 'name' => $product['name'],
    'description' => $description, 'sku' => $product['sku'] ?: null,
    'image' => $product['image_url'] ?: null, 'url' => $canonical,
    'offers' => ['@type' => 'Offer', 'priceCurrency' => $currency, 'price' => $product['price'],
      'availability' => (int)$product['stock_quantity'] > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', 'url' => $canonical]
] : null;
?>
<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= e($title) ?> | <?= e($siteName) ?></title><meta name="description" content="<?= e(textExcerpt($description, 0, 155)) ?>">
<?php if ($product): ?><link rel="canonical" href="<?= e($canonical) ?>"><meta property="og:type" content="product"><meta property="og:title" content="<?= e($product['name']) ?>"><meta property="og:description" content="<?= e(textExcerpt($description, 0, 155)) ?>"><?php if ($product['image_url']): ?><meta property="og:image" content="<?= e($product['image_url']) ?>"><?php endif ?><script type="application/ld+json"><?= json_encode($jsonLd, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?></script><?php endif ?>
<style>body{margin:0;color:#201e1a;font:16px Arial,sans-serif}header,main,footer{max-width:1160px;margin:auto;padding:24px}header{border-bottom:1px solid #e8e3da}a{color:#8d5d1e;text-decoration:none}.brand{font-weight:bold;letter-spacing:.14em}main{padding-top:60px}article{display:grid;grid-template-columns:1fr 1fr;gap:56px;align-items:center}.photo{min-height:440px;background:#faf7f1;display:grid;place-items:center}.photo img{width:100%;max-height:600px;object-fit:contain}.eyebrow{color:#ad7828;text-transform:uppercase;letter-spacing:.2em;font-size:12px}.price{font-size:24px}.muted{color:#77736c;line-height:1.7}.button{display:inline-block;background:#ad7828;color:#fff;padding:15px 24px;margin-top:18px;text-transform:uppercase;letter-spacing:.12em;font-size:12px}@media(max-width:700px){article{grid-template-columns:1fr;gap:28px}.photo{min-height:320px}main{padding-top:30px}}</style></head><body>
<header><a class="brand" href="/"><?= e($siteName) ?></a></header><main>
<?php if (!$product): ?><h1>We couldn’t find that watch</h1><p><a href="/">Return to the collection</a></p>
<?php else: ?><article><div class="photo"><?php if ($product['image_url']): ?><img src="<?= e($product['image_url']) ?>" alt="<?= e($product['name']) ?>"><?php else: ?><span>Product image coming soon</span><?php endif ?></div><div><p class="eyebrow"><a href="/categories/<?= e($product['category_slug']) ?>"><?= e($product['category_name']) ?></a></p><h1><?= e($product['name']) ?></h1><p class="price"><?= e($currency) ?> <?= e(number_format((float)$product['price'], 2)) ?><?php if ($product['compare_at_price']): ?> <del class="muted"><?= e($currency) ?> <?= e(number_format((float)$product['compare_at_price'], 2)) ?></del><?php endif ?></p><p class="muted"><?= nl2br(e($description)) ?></p><p class="muted"><?= (int)$product['stock_quantity'] > 0 ? 'Available to order' : 'Currently sold out' ?></p><button class="button" type="button" id="add-to-bag" data-product-id="<?= (int)$product['id'] ?>">Add to bag</button> <a class="button" href="/cart">View bag</a></div></article><?php endif ?>
</main><footer class="muted"><a href="/"><?= e($siteName) ?></a> · <a href="/privacy">Privacy</a> · <a href="/contact">Contact</a></footer><meta name="store-api-base" content="/api"><script src="/analytics-consent.js" defer></script><script>document.getElementById("add-to-bag")?.addEventListener("click",function(){const id=Number(this.dataset.productId);let items=[];try{items=JSON.parse(localStorage.getItem("timepieces-cart")||"[]")}catch{}const line=items.find(x=>x.product_id===id);if(line)line.quantity=Math.min(20,line.quantity+1);else items.push({product_id:id,quantity:1});localStorage.setItem("timepieces-cart",JSON.stringify(items));window.location.href="/cart";});</script></body></html>
