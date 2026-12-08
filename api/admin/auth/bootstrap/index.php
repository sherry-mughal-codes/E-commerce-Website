<?php
declare(strict_types=1);
require_once __DIR__ . '/../../../config.php';
requireJsonMethod('POST');

$setupSecret = envValue('ADMIN_BOOTSTRAP_SECRET') ?: '';
$provided = $_SERVER['HTTP_X_SETUP_TOKEN'] ?? '';
if (!$setupSecret || !$provided || !hash_equals($setupSecret, $provided)) {
    respond(['error' => 'Setup is unavailable.'], 404);
}

try {
    $data = requestJson();
    $username = trim((string)($data['username'] ?? ''));
    $email = strtolower(trim((string)($data['email'] ?? '')));
    $password = (string)($data['password'] ?? '');
    if (!preg_match('/^[a-zA-Z0-9_.-]{3,80}$/', $username) || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 12 || strlen($password) > 128) {
        respond(['error' => 'Choose a valid username, email, and a password of 12–128 characters.'], 422);
    }
    $pdo = db();
    $pdo->beginTransaction();
    $state = $pdo->query('SELECT completed FROM admin_bootstrap_state WHERE singleton_id = 1 FOR UPDATE')->fetchColumn();
    if ($state === false || (bool)$state || (int)$pdo->query('SELECT COUNT(*) FROM admins')->fetchColumn() > 0) {
        $pdo->rollBack();
        respond(['error' => 'The owner account is already set up.'], 409);
    }
    $insert = $pdo->prepare('INSERT INTO admins (username, email, password_hash) VALUES (?, ?, ?)');
    $algorithm = defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_DEFAULT;
    $insert->execute([$username, $email, password_hash($password, $algorithm)]);
    $pdo->exec('UPDATE admin_bootstrap_state SET completed = TRUE WHERE singleton_id = 1');
    $pdo->commit();
    startSecureSession();
    session_regenerate_id(true);
    $_SESSION['admin_id'] = (int)$pdo->lastInsertId();
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    respond(['data' => ['username' => $username, 'email' => $email, 'csrf_token' => $_SESSION['csrf_token']]], 201);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    error_log($error->getMessage());
    respond(['error' => 'Setup failed. The username or email may already be in use.'], 409);
}
