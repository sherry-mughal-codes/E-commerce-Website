<?php
declare(strict_types=1);
require_once __DIR__ . '/../../../config.php';
startSecureSession();
$customerId = filter_var($_SESSION['customer_id'] ?? null, FILTER_VALIDATE_INT);
if (!$customerId) respond(['error' => 'Sign in required.'], 401);
try {
    $stmt = db()->prepare('SELECT id, order_number, total, payment_status, order_status, courier_name, tracking_number, created_at FROM orders WHERE customer_id=? ORDER BY created_at DESC LIMIT 100');
    $stmt->execute([$customerId]);
    $orders = $stmt->fetchAll();
    $items = db()->prepare('SELECT product_name, quantity, unit_price FROM order_items WHERE order_id=?');
    foreach ($orders as &$order) { $items->execute([$order['id']]); $order['items'] = $items->fetchAll(); unset($order['id']); }
    unset($order);
    respond(['data' => $orders]);
} catch (Throwable $error) {
    error_log($error->getMessage());
    respond(['error' => 'Orders are temporarily unavailable.'], 503);
}
