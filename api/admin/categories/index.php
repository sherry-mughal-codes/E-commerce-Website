<?php
declare(strict_types=1);
require_once __DIR__ . '/../../config.php';
$adminId = requireAdmin();

try {
    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') {
        $rows = db()->query('SELECT c.id, c.name, c.slug, c.description, c.image_url, c.is_active, c.sort_order, (SELECT COUNT(*) FROM products p WHERE p.category_id=c.id) AS product_count FROM categories c ORDER BY c.sort_order, c.name')->fetchAll();
        respond(['data' => $rows]);
    }
    requireJsonMethod('POST');
    requireCsrf();
    $input = requestJson();
    $action = (string)($input['action'] ?? 'create');
    $id = filter_var($input['id'] ?? null, FILTER_VALIDATE_INT) ?: null;
    if ($action === 'delete') {
        if (!$id) respond(['error' => 'Choose a category to delete.'], 422);
        $pdo = db();
        $count = $pdo->prepare('SELECT COUNT(*) FROM products WHERE category_id=?');
        $count->execute([$id]);
        $productCount = (int)$count->fetchColumn();
        if ($productCount > 0) respond(['error' => "This category cannot be deleted because it contains {$productCount} product(s). Edit each product and move it to another category first."], 409);
        $delete = $pdo->prepare('DELETE FROM categories WHERE id=?');
        $delete->execute([$id]);
        if (!$delete->rowCount()) respond(['error' => 'Category not found.'], 404);
        $audit = $pdo->prepare('INSERT INTO admin_audit_log (admin_id, action, entity_type, entity_id) VALUES (?, ?, ?, ?)');
        $audit->execute([$adminId, 'category.deleted', 'category', $id]);
        respond(['data' => ['id' => $id]]);
    }
    if (!in_array($action, ['create', 'update'], true) || ($action === 'update' && !$id)) respond(['error' => 'Choose a valid category action.'], 422);
    $name = trim((string)($input['name'] ?? ''));
    $slug = strtolower(trim((string)($input['slug'] ?? '')));
    $description = trim((string)($input['description'] ?? ''));
    $imageUrl = trim((string)($input['image_url'] ?? ''));
    if (strlen($name) < 2 || strlen($name) > 120 || !preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $slug) || strlen($description) > 3000 || strlen($imageUrl) > 2048 || !validImageReference($imageUrl)) {
        respond(['error' => 'Enter a category name, valid URL slug, and valid image URL.'], 422);
    }
    $pdo = db();
    if ($action === 'update') {
        $stmt = $pdo->prepare('UPDATE categories SET name=?, slug=?, description=?, image_url=? WHERE id=?');
        $stmt->execute([$name, $slug, $description ?: null, $imageUrl ?: null, $id]);
        if (!$stmt->rowCount()) {
            $exists = $pdo->prepare('SELECT id FROM categories WHERE id=?');
            $exists->execute([$id]);
            if (!$exists->fetchColumn()) respond(['error' => 'Category not found.'], 404);
        }
        $auditAction = 'category.updated';
    } else {
        $stmt = $pdo->prepare('INSERT INTO categories (name, slug, description, image_url) VALUES (?, ?, ?, ?)');
        $stmt->execute([$name, $slug, $description ?: null, $imageUrl ?: null]);
        $id = (int)$pdo->lastInsertId();
        $auditAction = 'category.created';
    }
    $audit = $pdo->prepare('INSERT INTO admin_audit_log (admin_id, action, entity_type, entity_id) VALUES (?, ?, ?, ?)');
    $audit->execute([$adminId, $auditAction, 'category', $id]);
    respond(['data' => ['id' => $id]], 201);
} catch (Throwable $error) {
    error_log($error->getMessage());
    respond(['error' => 'Could not save category. It may have a duplicate slug.'], 409);
}
