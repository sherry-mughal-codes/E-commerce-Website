<?php
declare(strict_types=1);
require_once __DIR__ . '/../config.php';
try {
    $rows = db()->query('SELECT id, label, provider, payment_type, advance_percentage, account_title, account_name, account_number, instructions, whatsapp_number FROM payment_accounts WHERE is_active=1 ORDER BY sort_order, id')->fetchAll();
    respond(['data' => $rows], 200, 'public, max-age=30, stale-while-revalidate=120');
} catch (Throwable $error) {
    error_log($error->getMessage());
    respond(['error' => 'Payment methods are temporarily unavailable.'], 503);
}
