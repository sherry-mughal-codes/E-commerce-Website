<?php
declare(strict_types=1);
require_once __DIR__ . '/../../config.php';
$adminId = requireAdmin();

try {
    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') {
        $rows = db()->query('SELECT id, label, provider, payment_type, advance_percentage, account_title, account_name, account_number, instructions, whatsapp_number, sort_order, is_active FROM payment_accounts ORDER BY sort_order, id')->fetchAll();
        respond(['data' => $rows]);
    }
    requireJsonMethod('POST');
    requireCsrf();
    $input = requestJson();
    $action = (string)($input['action'] ?? 'save');
    $id = filter_var($input['id'] ?? null, FILTER_VALIDATE_INT) ?: null;
    if ($action === 'delete') {
        if (!$id) respond(['error' => 'Choose a payment account to delete.'], 422);
        $pdo = db();
        $delete = $pdo->prepare('DELETE FROM payment_accounts WHERE id=?');
        $delete->execute([$id]);
        if (!$delete->rowCount()) respond(['error' => 'Payment account not found.'], 404);
        $audit = $pdo->prepare('INSERT INTO admin_audit_log (admin_id, action, entity_type, entity_id) VALUES (?, ?, ?, ?)');
        $audit->execute([$adminId, 'payment_account.deleted', 'payment_account', $id]);
        respond(['data' => ['id' => $id]]);
    }
    if ($action !== 'save') respond(['error' => 'Choose a valid payment account action.'], 422);
    $paymentType = strtolower(trim((string)($input['payment_type'] ?? 'advance')));
    if (!in_array($paymentType, ['advance', 'cod', 'online'], true)) {
        respond(['error' => 'Choose Cash on Delivery, Advance payment, or Online payment.'], 422);
    }
    $advancePercentage = $paymentType === 'cod' ? 0.0 : ($paymentType === 'online' ? 100.0 : (float)($input['advance_percentage'] ?? 100));
    if ($paymentType === 'advance' && ($advancePercentage <= 0 || $advancePercentage > 100)) {
        respond(['error' => 'Advance percentage must be between 1 and 100.'], 422);
    }
    $provider = trim((string)($input['provider'] ?? ''));
    $title = trim((string)($input['account_title'] ?? ''));
    $accountName = trim((string)($input['account_name'] ?? ''));
    $number = trim((string)($input['account_number'] ?? ''));
    if ($paymentType === 'cod') {
        if ($provider === '') $provider = 'Cash on Delivery';
        if ($title === '') $title = 'Pay on Delivery';
        if ($number === '') $number = 'COD';
    }
    $label = $paymentType === 'cod'
        ? substr($provider, 0, 120)
        : substr(trim($provider . ' · ' . $title), 0, 120);
    $instructions = trim((string)($input['instructions'] ?? ''));
    $whatsapp = preg_replace('/\D/', '', (string)($input['whatsapp_number'] ?? ''));
    if (str_starts_with($whatsapp, '00')) $whatsapp = substr($whatsapp, 2);
    if ($whatsapp !== '' && !str_starts_with($whatsapp, '92')) $whatsapp = '92' . ltrim($whatsapp, '0');
    $active = !empty($input['is_active']) ? 1 : 0;
    if (strlen($label) < 2 || strlen($label) > 120 || strlen($provider) < 2 || strlen($provider) > 100 || strlen($title) < 2 || strlen($title) > 160 || strlen($accountName) > 160 || strlen($number) < 2 || strlen($number) > 120 || strlen($instructions) > 2000 || strlen($whatsapp) > 40) {
        respond(['error' => 'Check the payment label, provider, account title, and account number.'], 422);
    }
    $pdo = db();
    if ($id) {
        $stmt = $pdo->prepare('UPDATE payment_accounts SET label=?, provider=?, payment_type=?, advance_percentage=?, account_title=?, account_name=?, account_number=?, instructions=?, whatsapp_number=?, is_active=? WHERE id=?');
        $stmt->execute([$label, $provider, $paymentType, number_format($advancePercentage, 2, '.', ''), $title, $accountName ?: null, $number, $instructions ?: null, $whatsapp ?: null, $active, $id]);
        $action = 'payment_account.updated';
    } else {
        $stmt = $pdo->prepare('INSERT INTO payment_accounts (label, provider, payment_type, advance_percentage, account_title, account_name, account_number, instructions, whatsapp_number, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
        $stmt->execute([$label, $provider, $paymentType, number_format($advancePercentage, 2, '.', ''), $title, $accountName ?: null, $number, $instructions ?: null, $whatsapp ?: null, $active]);
        $id = (int)$pdo->lastInsertId();
        $action = 'payment_account.created';
    }
    $audit = $pdo->prepare('INSERT INTO admin_audit_log (admin_id, action, entity_type, entity_id) VALUES (?, ?, ?, ?)');
    $audit->execute([$adminId, $action, 'payment_account', $id]);
    respond(['data' => ['id' => $id]], 201);
} catch (Throwable $error) {
    error_log($error->getMessage());
    respond(['error' => 'Could not save payment account.'], 409);
}
