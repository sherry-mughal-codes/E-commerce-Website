<?php
declare(strict_types=1);
require_once __DIR__ . '/../../../config.php';
$adminId = requireAdmin();
requireJsonMethod('POST');
requireCsrf();

try {
    $data = requestJson();
    $username = trim((string)($data['username'] ?? ''));
    $email = strtolower(trim((string)($data['email'] ?? '')));
    $currentPassword = (string)($data['current_password'] ?? '');
    $newPassword = (string)($data['new_password'] ?? '');
    if (!preg_match('/^[a-zA-Z0-9_.-]{3,80}$/', $username) || !filter_var($email, FILTER_VALIDATE_EMAIL) || ($newPassword !== '' && (strlen($newPassword) < 12 || strlen($newPassword) > 128))) {
        respond(['error' => 'Enter a valid username and email. New passwords must be 12–128 characters.'], 422);
    }
    $pdo = db();
    $check = $pdo->prepare('SELECT password_hash FROM admins WHERE id = ?');
    $check->execute([$adminId]);
    $hash = $check->fetchColumn();
    if (!$hash || !password_verify($currentPassword, $hash)) respond(['error' => 'Current password is incorrect.'], 401);
    if ($newPassword !== '') {
        $algorithm = defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_DEFAULT;
        $update = $pdo->prepare('UPDATE admins SET username=?, email=?, password_hash=? WHERE id=?');
        $update->execute([$username, $email, password_hash($newPassword, $algorithm), $adminId]);
    } else {
        $update = $pdo->prepare('UPDATE admins SET username=?, email=? WHERE id=?');
        $update->execute([$username, $email, $adminId]);
    }
    session_regenerate_id(true);
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    $audit = $pdo->prepare('INSERT INTO admin_audit_log (admin_id, action, entity_type, entity_id) VALUES (?, ?, ?, ?)');
    $audit->execute([$adminId, 'admin.profile.updated', 'admin', $adminId]);
    respond(['data' => ['username' => $username, 'email' => $email, 'csrf_token' => $_SESSION['csrf_token']]]);
} catch (Throwable $error) {
    error_log($error->getMessage());
    respond(['error' => 'Profile could not be updated. The username or email may already be used.'], 409);
}
