<?php
declare(strict_types=1);
require_once __DIR__ . '/../../../config.php';
requireJsonMethod('POST');

try {
    $data = requestJson();
    $username = strtolower(trim((string)($data['username'] ?? '')));
    $password = (string)($data['password'] ?? '');
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    $userAllowed = rateLimit('admin-user:' . $username, 8, 900);
    $ipAllowed = rateLimit('admin-ip:' . $ip, 30, 900);
    if (!$userAllowed || !$ipAllowed) {
        respond(['error' => 'Unable to sign in right now. Wait and try again.'], 429);
    }
    $stmt = db()->prepare('SELECT id, username, email, password_hash FROM admins WHERE username = ? OR email = ? LIMIT 1');
    $stmt->execute([$username, $username]);
    $admin = $stmt->fetch();
    if (!$admin || !password_verify($password, $admin['password_hash'])) {
        respond(['error' => 'The username or password is incorrect.'], 401);
    }
    startSecureSession();
    session_regenerate_id(true);
    $_SESSION['admin_id'] = (int)$admin['id'];
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    respond(['data' => ['username' => $admin['username'], 'email' => $admin['email'], 'csrf_token' => $_SESSION['csrf_token']]]);
} catch (Throwable $error) {
    error_log($error->getMessage());
    respond(['error' => 'Sign in is temporarily unavailable.'], 503);
}
