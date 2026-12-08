<?php
declare(strict_types=1);
require_once __DIR__ . '/../config.php';
requireJsonMethod('POST');

try {
    $data = requestJson();
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    if (!rateLimit('order-ip:' . $ip, 12, 3600)) respond(['error' => 'Please wait before placing another order.'], 429);

    $name = trim((string)($data['customer_name'] ?? ''));
    $email = strtolower(trim((string)($data['customer_email'] ?? '')));
    $phone = trim((string)($data['customer_phone'] ?? ''));
    $accountId = filter_var($data['payment_account_id'] ?? null, FILTER_VALIDATE_INT);
    $address = is_array($data['shipping_address'] ?? null) ? $data['shipping_address'] : [];
    $items = is_array($data['items'] ?? null) ? $data['items'] : [];
    if (strlen($name) < 2 || strlen($name) > 160 || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($phone) < 7 || strlen($phone) > 40 || !$accountId || count($items) < 1 || count($items) > 30) {
        respond(['error' => 'Enter your name, email, phone number, payment method, and at least one product.'], 422);
    }
    $requiredAddress = ['address', 'city', 'region'];
    foreach ($requiredAddress as $field) {
        if (!isset($address[$field]) || strlen(trim((string)$address[$field])) < 2 || strlen((string)$address[$field]) > 180) respond(['error' => 'Complete your delivery address.'], 422);
    }
    foreach (['postal_code' => 24, 'country' => 80] as $field => $max) {
        if (isset($address[$field]) && strlen((string)$address[$field]) > $max) respond(['error' => 'Check your delivery address.'], 422);
    }

    $pdo = db();
    releaseExpiredReservations($pdo);
    $pdo->beginTransaction();
    $account = $pdo->prepare('SELECT id, label, provider, account_title, account_number, instructions, whatsapp_number FROM payment_accounts WHERE id=? AND is_active=1 FOR UPDATE');
    $account->execute([$accountId]);
    $paymentAccount = $account->fetch();
    if (!$paymentAccount) { $pdo->rollBack(); respond(['error' => 'Choose an available payment account.'], 422); }

    $orderItems = [];
    $subtotalCents = 0;
    $merged = [];
    foreach ($items as $item) {
        $productId = filter_var($item['product_id'] ?? null, FILTER_VALIDATE_INT);
        $quantity = filter_var($item['quantity'] ?? null, FILTER_VALIDATE_INT);
        if (!$productId || !$quantity || $quantity < 1 || $quantity > 20) { $pdo->rollBack(); respond(['error' => 'One of the cart quantities is invalid.'], 422); }
        $merged[$productId] = ($merged[$productId] ?? 0) + $quantity;
        if ($merged[$productId] > 20) { $pdo->rollBack(); respond(['error' => 'The cart quantity is too high.'], 422); }
    }
    ksort($merged);
    $lookup = $pdo->prepare('SELECT id, name, sku, price, stock_quantity, reserved_quantity FROM products WHERE id=? AND is_active=1 FOR UPDATE');
    foreach ($merged as $productId => $quantity) {
        $lookup->execute([$productId]);
        $product = $lookup->fetch();
        if (!$product || ((int)$product['stock_quantity'] - (int)$product['reserved_quantity']) < $quantity) {
            $pdo->rollBack();
            respond(['error' => 'A product in your cart is no longer available in that quantity.'], 409);
        }
        $subtotalCents += (int)round((float)$product['price'] * 100) * $quantity;
        $orderItems[] = ['id' => (int)$product['id'], 'name' => $product['name'], 'sku' => $product['sku'], 'price' => $product['price'], 'quantity' => $quantity];
    }
    $shippingCents = (int)round((float)storeSetting('shipping_fee', '0') * 100);
    $totalCents = $subtotalCents + $shippingCents;
    $subtotal = number_format($subtotalCents / 100, 2, '.', '');
    $shipping = number_format($shippingCents / 100, 2, '.', '');
    $total = number_format($totalCents / 100, 2, '.', '');
    $number = 'WT' . gmdate('ymd') . strtoupper(bin2hex(random_bytes(4)));
    $addressJson = json_encode($address, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    startSecureSession();
    $customerId = filter_var($_SESSION['customer_id'] ?? null, FILTER_VALIDATE_INT) ?: null;
    $order = $pdo->prepare(
        "INSERT INTO orders (order_number, customer_id, customer_name, customer_email, customer_phone, shipping_address,
          subtotal, shipping_amount, total, payment_account_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );
    $order->execute([$number, $customerId, $name, $email, $phone, $addressJson, $subtotal, $shipping, $total, $accountId]);
    $orderId = (int)$pdo->lastInsertId();
    $insertItem = $pdo->prepare('INSERT INTO order_items (order_id, product_id, product_name, product_sku, unit_price, quantity) VALUES (?, ?, ?, ?, ?, ?)');
    $reserve = $pdo->prepare('UPDATE products SET reserved_quantity=reserved_quantity+? WHERE id=?');
    foreach ($orderItems as $item) {
        $insertItem->execute([$orderId, $item['id'], $item['name'], $item['sku'], $item['price'], $item['quantity']]);
        $reserve->execute([$item['quantity'], $item['id']]);
    }
    $pdo->commit();
    respond(['data' => ['order_number' => $number, 'subtotal' => $subtotal, 'shipping' => $shipping, 'total' => $total, 'currency' => storeSetting('currency', 'PKR'), 'payment_account' => $paymentAccount] ], 201);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    error_log($error->getMessage());
    respond(['error' => 'We could not place that order. Please try again.'], 503);
}
