<?php
declare(strict_types=1);
require_once __DIR__ . '/../../../config.php';
requireJsonMethod('POST');

try {
    $data = requestJson();
    $email = strtolower(trim((string)($data['email'] ?? '')));
    $password = (string)($data['password'] ?? '');
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    $emailAllowed = rateLimit('customer-email:' . $email, 10, 900);
    $ipAllowed = rateLimit('customer-ip:' . $ip, 40, 900);
    if (!$emailAllowed || !$ipAllowed) respond(['error' => 'Unable to sign in right now. Wait and try again.'], 429);
    if (!preg_match('/^[^\s@]+@gmail\.com$/i', $email)) respond(['error' => 'Use the Gmail address connected to your account.'], 422);
    $stmt = db()->prepare('SELECT id, name, email, password_hash FROM customers WHERE email=? LIMIT 1');
    $stmt->execute([$email]);
    $customer = $stmt->fetch();
    if (!$customer || !password_verify($password, $customer['password_hash'])) respond(['error' => 'The email or password is incorrect.'], 401);
    startSecureSession();
    session_regenerate_id(true);
    $_SESSION['customer_id'] = (int)$customer['id'];
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    respond(['data' => ['name' => $customer['name'], 'email' => $customer['email'], 'csrf_token' => $_SESSION['csrf_token']]]);
} catch (Throwable $error) {
    error_log($error->getMessage());
    respond(['error' => 'Sign in is temporarily unavailable.'], 503);
}
