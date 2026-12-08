<?php
declare(strict_types=1);
require_once __DIR__ . '/../../../config.php';
requireJsonMethod('POST');

try {
    $data = requestJson();
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    $name = trim((string)($data['name'] ?? ''));
    $email = strtolower(trim((string)($data['email'] ?? '')));
    $password = (string)($data['password'] ?? '');
    if (!rateLimit('register-ip:' . $ip, 8, 3600)) respond(['error' => 'Please wait before trying to register again.'], 429);
    if (strlen($name) < 2 || strlen($name) > 160 || !preg_match('/^[^\s@]+@gmail\.com$/i', $email) || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 8 || strlen($password) > 128) {
        respond(['error' => 'Enter a valid name and Gmail address. Passwords must be 8–128 characters.'], 422);
    }
    $algorithm = defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_DEFAULT;
    $stmt = db()->prepare('INSERT INTO customers (name, email, password_hash) VALUES (?, ?, ?)');
    $stmt->execute([$name, $email, password_hash($password, $algorithm)]);
    startSecureSession();
    session_regenerate_id(true);
    $_SESSION['customer_id'] = (int)db()->lastInsertId();
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    respond(['data' => ['name' => $name, 'email' => $email, 'csrf_token' => $_SESSION['csrf_token']]], 201);
} catch (PDOException $error) {
    if ((string)$error->getCode() === '23000') respond(['error' => 'An account with this email may already exist.'], 409);
    error_log($error->getMessage());
    respond(['error' => 'Registration is temporarily unavailable.'], 503);
} catch (Throwable $error) {
    error_log($error->getMessage());
    respond(['error' => 'Registration is temporarily unavailable.'], 503);
}
