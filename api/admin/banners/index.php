<?php
declare(strict_types=1);
require_once __DIR__ . '/../../config.php';
$adminId = requireAdmin();

try {
    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') {
        $rows = db()->query('SELECT id, eyebrow, title, body, image_url, button_label, button_url, sort_order, is_active, starts_at, ends_at FROM banners ORDER BY sort_order, id')->fetchAll();
        respond(['data' => $rows]);
    }
    requireJsonMethod('POST');
    requireCsrf();
    $input = requestJson();
    $action = (string)($input['action'] ?? 'save');
    $id = filter_var($input['id'] ?? null, FILTER_VALIDATE_INT) ?: null;
    if ($action === 'delete') {
        if (!$id) respond(['error' => 'Choose a banner to delete.'], 422);
        $pdo = db();
        $delete = $pdo->prepare('DELETE FROM banners WHERE id=?');
        $delete->execute([$id]);
        if (!$delete->rowCount()) respond(['error' => 'Banner not found.'], 404);
        $audit = $pdo->prepare('INSERT INTO admin_audit_log (admin_id, action, entity_type, entity_id) VALUES (?, ?, ?, ?)');
        $audit->execute([$adminId, 'banner.deleted', 'banner', $id]);
        respond(['data' => ['id' => $id]]);
    }
    if ($action !== 'save') respond(['error' => 'Choose a valid banner action.'], 422);
    $eyebrow = trim((string)($input['eyebrow'] ?? ''));
    $title = trim((string)($input['title'] ?? ''));
    $body = trim((string)($input['body'] ?? ''));
    $image = trim((string)($input['image_url'] ?? ''));
    $buttonLabel = trim((string)($input['button_label'] ?? ''));
    $buttonUrl = trim((string)($input['button_url'] ?? ''));
    $active = !empty($input['is_active']) ? 1 : 0;
    $sortOrder = filter_var($input['sort_order'] ?? 0, FILTER_VALIDATE_INT);
    $safeButtonUrl = $buttonUrl === ''
        || (bool)preg_match('#^/(?!/)#', $buttonUrl)
        || (bool)preg_match('/^#[a-zA-Z][a-zA-Z0-9_-]*$/', $buttonUrl)
        || (filter_var($buttonUrl, FILTER_VALIDATE_URL) !== false && in_array(strtolower((string)parse_url($buttonUrl, PHP_URL_SCHEME)), ['http', 'https'], true));
    if (strlen($title) < 2 || strlen($title) > 180 || strlen($eyebrow) > 100 || strlen($body) > 2000 || strlen($image) > 2048 || !validImageReference($image) || strlen($buttonLabel) > 60 || strlen($buttonUrl) > 500 || !$safeButtonUrl || $sortOrder === false) {
        respond(['error' => 'Check the banner text, image URL, and button destination.'], 422);
    }
    $pdo = db();
    $fields = [$eyebrow ?: null, $title, $body ?: null, $image ?: null, $buttonLabel ?: null, $buttonUrl ?: null, $sortOrder, $active];
    if ($id) {
        $stmt = $pdo->prepare('UPDATE banners SET eyebrow=?, title=?, body=?, image_url=?, button_label=?, button_url=?, sort_order=?, is_active=? WHERE id=?');
        $stmt->execute([...$fields, $id]);
        $action = 'banner.updated';
    } else {
        $stmt = $pdo->prepare('INSERT INTO banners (eyebrow, title, body, image_url, button_label, button_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
        $stmt->execute($fields);
        $id = (int)$pdo->lastInsertId();
        $action = 'banner.created';
    }
    $audit = $pdo->prepare('INSERT INTO admin_audit_log (admin_id, action, entity_type, entity_id) VALUES (?, ?, ?, ?)');
    $audit->execute([$adminId, $action, 'banner', $id]);
    respond(['data' => ['id' => $id]], 201);
} catch (Throwable $error) {
    error_log($error->getMessage());
    respond(['error' => 'Could not save this banner.'], 409);
}
