<?php
declare(strict_types=1);
require_once __DIR__ . '/../../config.php';
$adminId = requireAdmin();

try {
    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') {
        $page = max(1, (int)($_GET['page'] ?? 1));
        $perPage = min(50, max(10, (int)($_GET['per_page'] ?? 25)));
        $search = trim((string)($_GET['q'] ?? ''));
        if (strlen($search) > 120) respond(['error' => 'Search text is too long.'], 422);
        $paymentStatus = (string)($_GET['payment_status'] ?? '');
        $orderStatus = (string)($_GET['order_status'] ?? '');
        $validPayment = ['', 'awaiting_proof', 'proof_submitted', 'confirmed', 'rejected', 'refunded'];
        $validOrder = ['', 'pending', 'processing', 'shipped', 'delivered', 'cancelled'];
        if (!in_array($paymentStatus, $validPayment, true) || !in_array($orderStatus, $validOrder, true)) respond(['error' => 'Choose a valid order filter.'], 422);

        $conditions = [];
        $params = [];
        if ($search !== '') {
            $conditions[] = '(o.order_number LIKE :search_order OR o.customer_name LIKE :search_name OR o.customer_email LIKE :search_email OR o.customer_phone LIKE :search_phone)';
            $term = '%' . $search . '%';
            $params['search_order'] = $term;
            $params['search_name'] = $term;
            $params['search_email'] = $term;
            $params['search_phone'] = $term;
        }
        if ($paymentStatus !== '') { $conditions[] = 'o.payment_status = :payment_status'; $params['payment_status'] = $paymentStatus; }
        if ($orderStatus !== '') { $conditions[] = 'o.order_status = :order_status'; $params['order_status'] = $orderStatus; }
        $where = $conditions ? ' WHERE ' . implode(' AND ', $conditions) : '';
        $pdo = db();
        $count = $pdo->prepare('SELECT COUNT(*) FROM orders o' . $where);
        $count->execute($params);
        $total = (int)$count->fetchColumn();
        $pages = max(1, (int)ceil($total / $perPage));
        if ($page > $pages) $page = $pages;
        $offset = ($page - 1) * $perPage;
        $stmt = $pdo->prepare(
            'SELECT o.id, o.order_number, o.customer_name, o.customer_email, o.customer_phone, o.shipping_address, o.subtotal,
                    o.shipping_amount, o.total, o.payment_status, o.order_status, o.courier_name, o.tracking_number, o.created_at, o.inventory_committed
             FROM orders o' . $where . ' ORDER BY o.created_at DESC, o.id DESC LIMIT :limit OFFSET :offset'
        );
        foreach ($params as $key => $value) $stmt->bindValue(':' . $key, $value, PDO::PARAM_STR);
        $stmt->bindValue(':limit', $perPage, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
        $stmt->execute();
        $orders = $stmt->fetchAll();
        if ($orders) {
            $ids = array_map(static fn(array $order): int => (int)$order['id'], $orders);
            $placeholders = implode(',', array_fill(0, count($ids), '?'));
            $itemsStmt = $pdo->prepare("SELECT order_id, product_name, quantity, unit_price FROM order_items WHERE order_id IN ({$placeholders}) ORDER BY order_id, id");
            $itemsStmt->execute($ids);
            $itemsByOrder = [];
            foreach ($itemsStmt->fetchAll() as $item) $itemsByOrder[(int)$item['order_id']][] = ['product_name' => $item['product_name'], 'quantity' => $item['quantity'], 'unit_price' => $item['unit_price']];
            foreach ($orders as &$order) {
                $order['items'] = $itemsByOrder[(int)$order['id']] ?? [];
            }
            unset($order);
        }
        respond(['data' => $orders, 'meta' => ['page' => $page, 'per_page' => $perPage, 'total' => $total, 'total_pages' => $pages]]);
    }
    requireJsonMethod('POST');
    requireCsrf();
    $data = requestJson();
    $id = filter_var($data['id'] ?? null, FILTER_VALIDATE_INT);
    $paymentStatus = (string)($data['payment_status'] ?? '');
    $orderStatus = (string)($data['order_status'] ?? '');
    $courier = trim((string)($data['courier_name'] ?? ''));
    $tracking = trim((string)($data['tracking_number'] ?? ''));
    $validPayment = ['awaiting_proof', 'proof_submitted', 'confirmed', 'rejected', 'refunded'];
    $validOrder = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
    if (!$id || !in_array($paymentStatus, $validPayment, true) || !in_array($orderStatus, $validOrder, true) || strlen($courier) > 120 || strlen($tracking) > 120) respond(['error' => 'Choose a valid order and status.'], 422);
    $pdo = db();
    $pdo->beginTransaction();
    $read = $pdo->prepare('SELECT o.payment_status, o.order_status, o.inventory_committed, o.order_number, o.customer_id, c.email AS registered_email, c.name AS registered_name FROM orders o LEFT JOIN customers c ON c.id=o.customer_id WHERE o.id=? FOR UPDATE');
    $read->execute([$id]);
    $current = $read->fetch();
    if (!$current) { $pdo->rollBack(); respond(['error' => 'Order not found.'], 404); }
    if (in_array($orderStatus, ['processing', 'shipped', 'delivered'], true) && $paymentStatus !== 'confirmed') {
        $pdo->rollBack();
        respond(['error' => 'Confirm payment before processing or dispatching an order.'], 409);
    }
    $lines = $pdo->prepare('SELECT product_id, quantity FROM order_items WHERE order_id=? AND product_id IS NOT NULL ORDER BY product_id FOR UPDATE');
    $lines->execute([$id]);
    $items = $lines->fetchAll();

    if ($paymentStatus === 'confirmed' && !(bool)$current['inventory_committed']) {
        $apply = $pdo->prepare('UPDATE products SET stock_quantity=stock_quantity-?, reserved_quantity=reserved_quantity-? WHERE id=? AND stock_quantity>=? AND reserved_quantity>=?');
        foreach ($items as $item) {
            $qty = (int)$item['quantity'];
            $apply->execute([$qty, $qty, $item['product_id'], $qty, $qty]);
            if ($apply->rowCount() !== 1) { $pdo->rollBack(); respond(['error' => 'Inventory changed; review this order before confirming payment.'], 409); }
        }
        $pdo->prepare('UPDATE orders SET inventory_committed=TRUE WHERE id=?')->execute([$id]);
    } elseif (($paymentStatus === 'rejected' || $paymentStatus === 'refunded' || $orderStatus === 'cancelled') && !(bool)$current['inventory_committed']) {
        $release = $pdo->prepare('UPDATE products SET reserved_quantity=reserved_quantity-? WHERE id=? AND reserved_quantity>=?');
        foreach ($items as $item) {
            $qty = (int)$item['quantity'];
            $release->execute([$qty, $item['product_id'], $qty]);
            if ($release->rowCount() !== 1) { $pdo->rollBack(); respond(['error' => 'Inventory reservation could not be released.'], 409); }
        }
    }
    $statusChanged = $paymentStatus !== $current['payment_status'] || $orderStatus !== $current['order_status'];
    $update = $pdo->prepare('UPDATE orders SET payment_status=?, order_status=?, courier_name=?, tracking_number=? WHERE id=?');
    $update->execute([$paymentStatus, $orderStatus, $courier ?: null, $tracking ?: null, $id]);
    $audit = $pdo->prepare('INSERT INTO admin_audit_log (admin_id, action, entity_type, entity_id) VALUES (?, ?, ?, ?)');
    $audit->execute([$adminId, 'order.status.updated', 'order', $id]);
    $pdo->commit();
    $emailSent = null;
    if ($statusChanged && $current['customer_id'] && filter_var($current['registered_email'] ?? '', FILTER_VALIDATE_EMAIL)) {
        require_once __DIR__ . '/../../mail.php';
        $paymentLabels = ['awaiting_proof' => 'Awaiting payment proof', 'proof_submitted' => 'Payment proof received', 'confirmed' => 'Payment verified', 'rejected' => 'Payment rejected', 'refunded' => 'Payment refunded'];
        $orderLabels = ['pending' => 'Pending', 'processing' => 'In progress', 'shipped' => 'Dispatched', 'delivered' => 'Completed', 'cancelled' => 'Cancelled'];
        $message = "Hello {$current['registered_name']},\n\nThe status of your order {$current['order_number']} has been updated.\nPayment: {$paymentLabels[$paymentStatus]}\nOrder: {$orderLabels[$orderStatus]}";
        if ($courier !== '') $message .= "\nCourier: {$courier}";
        if ($tracking !== '') $message .= "\nTracking number: {$tracking}";
        $message .= "\n\nThank you for shopping with us.";
        $emailSent = sendPlainEmail($current['registered_email'], 'Order status update: ' . $current['order_number'], $message);
    }
    respond(['data' => ['email_sent' => $emailSent]]);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    error_log($error->getMessage());
    respond(['error' => 'Could not update this order.'], 409);
}
