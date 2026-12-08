<?php
declare(strict_types=1);
require_once __DIR__ . '/../../../../config.php';
requireJsonMethod('POST');
try {
    $data = requestJson();
    $token = (string)($data['token'] ?? '');
    $password = (string)($data['password'] ?? '');
    if (strlen($token) < 32 || strlen($token) > 100 || strlen($password) < 8 || strlen($password) > 128) respond(['error' => 'This reset link is invalid or expired, or the password is too short.'], 422);
    $pdo = db();
    $pdo->beginTransaction();
    $stmt = $pdo->prepare('SELECT id, customer_id FROM password_reset_tokens WHERE token_hash=? AND used_at IS NULL AND expires_at > NOW() FOR UPDATE');
    $stmt->execute([hash('sha256', $token)]);
    $reset = $stmt->fetch();
    if (!$reset) { $pdo->rollBack(); respond(['error' => 'This reset link is invalid or expired.'], 422); }
    $algorithm = defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_DEFAULT;
    $pdo->prepare('UPDATE customers SET password_hash=? WHERE id=?')->execute([password_hash($password, $algorithm), $reset['customer_id']]);
    $pdo->prepare('UPDATE password_reset_tokens SET used_at=NOW() WHERE customer_id=? AND used_at IS NULL')->execute([$reset['customer_id']]);
    $pdo->commit();
    respond(['data' => 'Password updated. You can now sign in.']);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    error_log($error->getMessage());
    respond(['error' => 'Password reset is temporarily unavailable.'], 503);
}
