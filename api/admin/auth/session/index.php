<?php
declare(strict_types=1);
require_once __DIR__ . '/../../../config.php';
startSecureSession();

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') {
    $id = filter_var($_SESSION['admin_id'] ?? null, FILTER_VALIDATE_INT);
    if (!$id) respond(['data' => null]);
    $stmt = db()->prepare('SELECT username, email FROM admins WHERE id = ? LIMIT 1');
    $stmt->execute([$id]);
    $admin = $stmt->fetch();
    if (!$admin) respond(['data' => null]);
    if (empty($_SESSION['csrf_token'])) $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    respond(['data' => ['username' => $admin['username'], 'email' => $admin['email'], 'csrf_token' => $_SESSION['csrf_token']]]);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'DELETE') {
    requireAdmin();
    requireCsrf();
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
    }
    session_destroy();
    respond(['data' => true]);
}
header('Allow: GET, DELETE');
respond(['error' => 'Method not allowed.'], 405);
