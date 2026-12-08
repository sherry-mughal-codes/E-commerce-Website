<?php
declare(strict_types=1);
require_once __DIR__ . '/../config.php';

try {
    $stmt = db()->query(
        "SELECT id, eyebrow, title, body, image_url, button_label, button_url
         FROM banners WHERE is_active = 1 AND (starts_at IS NULL OR starts_at <= NOW())
         AND (ends_at IS NULL OR ends_at >= NOW()) ORDER BY sort_order, id"
    );
    respond(['data' => $stmt->fetchAll()], 200, 'public, max-age=30, stale-while-revalidate=120');
} catch (Throwable $error) {
    error_log($error->getMessage());
    respond(['error' => 'Promotions are temporarily unavailable.'], 503);
}
