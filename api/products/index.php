<?php
declare(strict_types=1);
require_once __DIR__ . '/../config.php';

try {
    $stmt = db()->query(
        "SELECT p.id, p.name, p.brand, p.slug, p.sku, p.description, p.price, p.compare_at_price,
                (p.stock_quantity - p.reserved_quantity) AS stock_quantity, p.image_url, c.id AS category_id, c.name AS category_name, c.slug AS category_slug
         FROM products p INNER JOIN categories c ON c.id = p.category_id
         WHERE p.is_active = 1 AND c.is_active = 1
         ORDER BY p.created_at DESC LIMIT 48"
    );
    respond(['data' => $stmt->fetchAll()], 200, 'private, no-store, max-age=0');
} catch (Throwable $error) {
    error_log($error->getMessage());
    respond(['error' => 'Products are temporarily unavailable.'], 503);
}
