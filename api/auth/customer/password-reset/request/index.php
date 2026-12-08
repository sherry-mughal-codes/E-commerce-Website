<?php
declare(strict_types=1);
require_once __DIR__ . '/../../../../config.php';
require_once __DIR__ . '/../../../../mail.php';
requireJsonMethod('POST');
$generic = ['data' => 'If an account exists for this email, a reset link will be sent.'];

try {
    $data = requestJson();
    $email = strtolower(trim((string)($data['email'] ?? '')));
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    if (!rateLimit('password-reset-ip:' . $ip, 6, 3600) || !rateLimit('password-reset-email:' . $email, 4, 3600)) respond($generic);
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) respond($generic);
    $pdo = db();
    $stmt = $pdo->prepare('SELECT id FROM customers WHERE email=? LIMIT 1');
    $stmt->execute([$email]);
    $customerId = $stmt->fetchColumn();
    if ($customerId) {
        $token = rtrim(strtr(base64_encode(random_bytes(32)), '+/', '-_'), '=');
        $tokenHash = hash('sha256', $token);
        $pdo->prepare('UPDATE password_reset_tokens SET used_at=NOW() WHERE customer_id=? AND used_at IS NULL')->execute([$customerId]);
        $pdo->prepare('INSERT INTO password_reset_tokens (customer_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 60 MINUTE))')->execute([$customerId, $tokenHash]);
        $base = rtrim(envValue('PUBLIC_SITE_URL') ?: '', '/');
        $url = $base . '/account/reset?token=' . rawurlencode($token);
        $sent = sendPlainEmail($email, 'Reset your password', "Use this one-time link to reset your password. It expires in 60 minutes.\n\n{$url}\n\nIf you did not request this, ignore this email.");
        if (!$sent) error_log('Password reset email could not be sent for customer id ' . (int)$customerId);
    }
    respond($generic);
} catch (Throwable $error) {
    error_log($error->getMessage());
    respond($generic);
}
