<?php
declare(strict_types=1);
require_once __DIR__ . '/../config.php';

try {
    $stmt = db()->query(
        "SELECT c.id, c.name, c.slug, c.description, c.image_url, COUNT(p.id) AS product_count
         FROM categories c LEFT JOIN products p ON p.category_id = c.id AND p.is_active = 1 AND (p.stock_quantity - p.reserved_quantity) > 0
         WHERE c.is_active = 1 GROUP BY c.id ORDER BY c.sort_order, c.name"
    );
    respond(['data' => $stmt->fetchAll()], 200, 'public, max-age=30, stale-while-revalidate=120');
} catch (Throwable $error) {
    error_log($error->getMessage());
    respond(['error' => 'Categories are temporarily unavailable.'], 503);
}
