<?php
declare(strict_types=1);
require_once __DIR__ . '/../../config.php';
$adminId = requireAdmin();

try {
    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') {
        $stmt = db()->query(
            "SELECT p.id, p.name, p.brand, p.slug, p.sku, p.description, p.price, p.compare_at_price,
                    p.stock_quantity, p.reserved_quantity, p.image_url, p.gallery_images, p.specifications, p.is_active, p.category_id, c.name AS category_name
             FROM products p INNER JOIN categories c ON c.id = p.category_id
             ORDER BY p.updated_at DESC LIMIT 200"
        );
        $rows = array_map('decodeProductRow', $stmt->fetchAll());
        respond(['data' => $rows]);
    }
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
        header('Allow: GET, POST');
        respond(['error' => 'Method not allowed.'], 405);
    }
    requireCsrf();
    $input = requestJson();
    $action = (string)($input['action'] ?? 'create');
    if ($action === 'delete') {
        $productId = filter_var($input['id'] ?? null, FILTER_VALIDATE_INT);
        if (!$productId) respond(['error' => 'Choose a product to delete.'], 422);
        $pdo = db();
        $pdo->beginTransaction();
        $read = $pdo->prepare('SELECT reserved_quantity FROM products WHERE id=? FOR UPDATE');
        $read->execute([$productId]);
        $reserved = $read->fetchColumn();
        if ($reserved === false) { $pdo->rollBack(); respond(['error' => 'Product not found.'], 404); }
        if ((int)$reserved > 0) { $pdo->rollBack(); respond(['error' => 'This product has stock reserved for pending orders. Resolve those orders before deleting it.'], 409); }
        $delete = $pdo->prepare('DELETE FROM products WHERE id=?');
        $delete->execute([$productId]);
        $audit = $pdo->prepare('INSERT INTO admin_audit_log (admin_id, action, entity_type, entity_id) VALUES (?, ?, ?, ?)');
        $audit->execute([$adminId, 'product.deleted', 'product', $productId]);
        $pdo->commit();
        respond(['data' => ['id' => $productId]]);
    }
    if ($action !== 'create') respond(['error' => 'Choose a valid product action.'], 422);
    $name = trim((string)($input['name'] ?? ''));
    $brand = trim((string)($input['brand'] ?? ''));
    $slug = strtolower(trim((string)($input['slug'] ?? '')));
    $sku = trim((string)($input['sku'] ?? ''));
    $description = trim((string)($input['description'] ?? ''));
    $categoryId = filter_var($input['category_id'] ?? null, FILTER_VALIDATE_INT);
    $price = filter_var($input['price'] ?? null, FILTER_VALIDATE_FLOAT);
    $compareAt = ($input['compare_at_price'] ?? '') === '' ? null : filter_var($input['compare_at_price'], FILTER_VALIDATE_FLOAT);
    $stock = filter_var($input['stock_quantity'] ?? null, FILTER_VALIDATE_INT);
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
    if (strlen($name) < 2 || strlen($name) > 180 || strlen($brand) > 120 || !preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $slug) || !$categoryId || $price === false || $price < 0 || $stock === false || $stock < 0 || ($compareAt !== null && ($compareAt === false || $compareAt < 0)) || strlen($sku) > 80 || strlen($description) > 5000 || strlen($image) > 2048 || !validImageReference($image)) {
        respond(['error' => 'Check the product name, category, slug, price, stock, and image URL.'], 422);
    }
    $category = db()->prepare('SELECT id FROM categories WHERE id = ? AND is_active = 1');
    $category->execute([$categoryId]);
    if (!$category->fetchColumn()) respond(['error' => 'Choose an active category.'], 422);
    $stmt = db()->prepare(
        'INSERT INTO products (category_id, brand, name, slug, sku, description, price, compare_at_price, stock_quantity, image_url, gallery_images, specifications)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $galleryJson = json_encode($gallery, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    $specsJson = json_encode($specs, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    $stmt->execute([$categoryId, $brand ?: null, $name, $slug, $sku ?: null, $description ?: null, $price, $compareAt, $stock, $image ?: null, $galleryJson, $specsJson]);
    $productId = (int)db()->lastInsertId();
    $audit = db()->prepare('INSERT INTO admin_audit_log (admin_id, action, entity_type, entity_id) VALUES (?, ?, ?, ?)');
    $audit->execute([$adminId, 'product.created', 'product', $productId]);
    respond(['data' => ['id' => $productId]], 201);
} catch (Throwable $error) {
    error_log($error->getMessage());
    respond(['error' => 'Could not save the product. Check for a duplicate slug or SKU.'], 409);
}
