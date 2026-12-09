<?php
declare(strict_types=1);
require_once __DIR__ . '/../../../config.php';
$adminId = requireAdmin();
requireJsonMethod('POST');
requireCsrf();

try {
    $input = requestJson();
    $id = filter_var($input['id'] ?? null, FILTER_VALIDATE_INT);
    $name = trim((string)($input['name'] ?? ''));
    $brand = trim((string)($input['brand'] ?? ''));
    $slug = strtolower(trim((string)($input['slug'] ?? '')));
    $sku = trim((string)($input['sku'] ?? ''));
    $description = trim((string)($input['description'] ?? ''));
    $categoryId = filter_var($input['category_id'] ?? null, FILTER_VALIDATE_INT);
    $price = filter_var($input['price'] ?? null, FILTER_VALIDATE_FLOAT);
    $compareAt = ($input['compare_at_price'] ?? '') === '' ? null : filter_var($input['compare_at_price'], FILTER_VALIDATE_FLOAT);
    $stock = filter_var($input['stock_quantity'] ?? null, FILTER_VALIDATE_INT);
    $active = !empty($input['is_active']) ? 1 : 0;
    $image = trim((string)($input['image_url'] ?? ''));
    $gallery = normalizeGalleryImages($input['gallery_images'] ?? []);
    $specs = normalizeSpecifications($input['specifications'] ?? []);
    if ($gallery === null) {
        respond(['error' => 'One or more gallery image URLs are invalid.'], 422);
    }
    if ($image === '' && count($gallery) > 0) {
        $image = $gallery[0];
    } elseif ($image !== '' && !in_array($image, $gallery, true)) {
        array_unshift($gallery, $image);
    }
    if (!$id || strlen($name) < 2 || strlen($name) > 180 || strlen($brand) > 120 || !preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $slug) || !$categoryId || $price === false || $price < 0 || $stock === false || $stock < 0 || ($compareAt !== null && ($compareAt === false || $compareAt < 0)) || strlen($sku) > 80 || strlen($description) > 5000 || strlen($image) > 2048 || !validImageReference($image)) {
        respond(['error' => 'Check the product name, category, slug, price, stock, and image URL.'], 422);
    }
    $pdo = db();
    $pdo->beginTransaction();
    $category = $pdo->prepare('SELECT id FROM categories WHERE id = ?');
    $category->execute([$categoryId]);
    if (!$category->fetchColumn()) { $pdo->rollBack(); respond(['error' => 'Choose a valid category.'], 422); }
    $reserved = $pdo->prepare('SELECT reserved_quantity FROM products WHERE id=? FOR UPDATE');
    $reserved->execute([$id]);
    $reservedQuantity = $reserved->fetchColumn();
    if ($reservedQuantity === false) { $pdo->rollBack(); respond(['error' => 'Product not found.'], 404); }
    if ($stock < (int)$reservedQuantity) { $pdo->rollBack(); respond(['error' => 'Stock cannot be set below the quantity reserved for pending orders.'], 409); }
    $stmt = $pdo->prepare(
        'UPDATE products SET category_id=?, brand=?, name=?, slug=?, sku=?, description=?, price=?, compare_at_price=?, stock_quantity=?, image_url=?, gallery_images=?, specifications=?, is_active=? WHERE id=?'
    );
    $galleryJson = json_encode($gallery, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    $specsJson = json_encode($specs, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    $stmt->execute([$categoryId, $brand ?: null, $name, $slug, $sku ?: null, $description ?: null, $price, $compareAt, $stock, $image ?: null, $galleryJson, $specsJson, $active, $id]);
    $audit = $pdo->prepare('INSERT INTO admin_audit_log (admin_id, action, entity_type, entity_id) VALUES (?, ?, ?, ?)');
    $audit->execute([$adminId, 'product.updated', 'product', $id]);
    $pdo->commit();
    respond(['data' => true]);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    error_log($error->getMessage());
    respond(['error' => 'Could not update the product. Check for a duplicate slug or SKU.'], 409);
}
