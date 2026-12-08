<?php
declare(strict_types=1);
require_once __DIR__ . '/../../../config.php';
startSecureSession();
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') {
    $id = filter_var($_SESSION['customer_id'] ?? null, FILTER_VALIDATE_INT);
    if (!$id) respond(['data' => null]);
    $stmt = db()->prepare('SELECT name, email FROM customers WHERE id=?');
    $stmt->execute([$id]);
    $customer = $stmt->fetch();
    if (!$customer) respond(['data' => null]);
    if (empty($_SESSION['csrf_token'])) $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    respond(['data' => [...$customer, 'csrf_token' => $_SESSION['csrf_token']]]);
}
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'DELETE') {
    requireCsrf();
    $_SESSION = [];
    session_destroy();
    respond(['data' => true]);
}
header('Allow: GET, DELETE');
respond(['error' => 'Method not allowed.'], 405);
