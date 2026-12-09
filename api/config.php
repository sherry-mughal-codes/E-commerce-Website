<?php
declare(strict_types=1);

function envValue(string $key, string $default = ''): string
{
    static $private = null;
    if ($private === null) {
        $privatePath = getenv('STORE_PRIVATE_CONFIG') ?: dirname(__DIR__, 2) . '/store-private-config.php';
        $private = is_file($privatePath) ? (require $privatePath) : [];
        if (!is_array($private)) $private = [];
    }
    $environment = getenv($key);
    if ($environment !== false) return (string)$environment;
    return array_key_exists($key, $private) ? (string)$private[$key] : $default;
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) return $pdo;

    $host = envValue('DB_HOST', 'database');
    $name = envValue('DB_NAME', 'watch_store');
    $user = envValue('DB_USER', 'store_app');
    $password = envValue('DB_PASSWORD');
    if (!$password) throw new RuntimeException('Database credentials are not configured.');

    $pdo = new PDO("mysql:host={$host};dbname={$name};charset=utf8mb4", $user, $password, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    return $pdo;
}

function respond(array $data, int $status = 200, string $cacheControl = 'no-store'): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: ' . $cacheControl);
    echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function startSecureSession(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) return;
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => $https,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

function requireAdmin(): int
{
    startSecureSession();
    $id = filter_var($_SESSION['admin_id'] ?? null, FILTER_VALIDATE_INT);
    if (!$id) respond(['error' => 'Sign in required.'], 401);
    $check = db()->prepare('SELECT id FROM admins WHERE id = ? LIMIT 1');
    $check->execute([$id]);
    if (!$check->fetchColumn()) {
        $_SESSION = [];
        session_destroy();
        respond(['error' => 'Sign in required.'], 401);
    }
    return (int)$id;
}

function requireCsrf(): void
{
    startSecureSession();
    $provided = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    $expected = $_SESSION['csrf_token'] ?? '';
    if (!$expected || !$provided || !hash_equals($expected, $provided)) {
        respond(['error' => 'Your session has expired. Refresh and try again.'], 419);
    }
}

function requestJson(): array
{
    $body = file_get_contents('php://input');
    $data = json_decode($body ?: '', true);
    if (!is_array($data)) respond(['error' => 'Invalid request data.'], 400);
    return $data;
}

function storeSetting(string $key, string $default = ''): string
{
    static $cache = [];
    if (array_key_exists($key, $cache)) return $cache[$key];
    $stmt = db()->prepare('SELECT setting_value FROM site_settings WHERE setting_key = ? LIMIT 1');
    $stmt->execute([$key]);
    $value = $stmt->fetchColumn();
    $cache[$key] = $value === false ? $default : (string)$value;
    return $cache[$key];
}

function validImageReference(string $url): bool
{
    if ($url === '') return true;
    if (preg_match('#^/uploads/(products|banners|categories|branding)/[a-f0-9]{40}\.(jpg|png|webp)$#i', $url)) return true;
    $parts = parse_url($url);
    return is_array($parts) && in_array(strtolower((string)($parts['scheme'] ?? '')), ['http', 'https'], true)
        && !empty($parts['host']) && filter_var($url, FILTER_VALIDATE_URL) !== false;
}

function textExcerpt(string $text, int $start, int $length): string
{
    return function_exists('mb_substr') ? mb_substr($text, $start, $length, 'UTF-8') : substr($text, $start, $length);
}

function normalizeGalleryImages(mixed $raw): ?array
{
    if (!is_array($raw)) return [];
    $clean = [];
    foreach ($raw as $item) {
        $url = trim((string)$item);
        if ($url === '') continue;
        if (strlen($url) > 2048 || !validImageReference($url)) return null;
        if (!in_array($url, $clean, true)) $clean[] = $url;
        if (count($clean) >= 20) break;
    }
    return $clean;
}

function normalizeSpecifications(mixed $raw): array
{
    if (!is_array($raw)) return [];
    $clean = [];
    foreach ($raw as $item) {
        if (!is_array($item)) continue;
        $label = trim((string)($item['label'] ?? ''));
        $value = trim((string)($item['value'] ?? ''));
        if ($label === '' || $value === '') continue;
        $clean[] = [
            'label' => textExcerpt($label, 0, 80),
            'value' => textExcerpt($value, 0, 240),
        ];
        if (count($clean) >= 25) break;
    }
    return $clean;
}

function decodeProductRow(array $row): array
{
    $gallery = [];
    if (!empty($row['gallery_images'])) {
        $decoded = json_decode((string)$row['gallery_images'], true);
        if (is_array($decoded)) $gallery = array_values(array_filter(array_map('strval', $decoded)));
    }
    if (!empty($row['image_url']) && !in_array($row['image_url'], $gallery, true)) {
        array_unshift($gallery, (string)$row['image_url']);
    }
    $specs = [];
    if (!empty($row['specifications'])) {
        $decoded = json_decode((string)$row['specifications'], true);
        if (is_array($decoded)) $specs = $decoded;
    }
    $row['gallery_images'] = $gallery;
    $row['specifications'] = $specs;
    return $row;
}

function releaseExpiredReservations(PDO $pdo): void
{
    $pdo->beginTransaction();
    try {
        $stale = $pdo->query("SELECT id FROM orders WHERE payment_status='awaiting_proof' AND order_status='pending'
            AND inventory_committed=FALSE AND created_at < DATE_SUB(NOW(), INTERVAL 24 HOUR)
            ORDER BY id LIMIT 100 FOR UPDATE")->fetchAll(PDO::FETCH_COLUMN);
        $lines = $pdo->prepare('SELECT product_id, quantity FROM order_items WHERE order_id=? AND product_id IS NOT NULL ORDER BY product_id FOR UPDATE');
        $release = $pdo->prepare('UPDATE products SET reserved_quantity=reserved_quantity-? WHERE id=? AND reserved_quantity>=?');
        $expire = $pdo->prepare("UPDATE orders SET payment_status='rejected', order_status='cancelled' WHERE id=?");
        foreach ($stale as $orderId) {
            $lines->execute([$orderId]);
            foreach ($lines->fetchAll() as $item) {
                $quantity = (int)$item['quantity'];
                $release->execute([$quantity, $item['product_id'], $quantity]);
                if ($release->rowCount() !== 1) throw new RuntimeException('Expired inventory reservation is inconsistent.');
            }
            $expire->execute([$orderId]);
        }
        $pdo->commit();
    } catch (Throwable $error) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $error;
    }
}

function rateLimit(string $bucket, int $limit, int $seconds): bool
{
    $pdo = db();
    $key = hash('sha256', $bucket);
    $sql = "INSERT INTO rate_limit_buckets (bucket_key, window_started, hits)
            VALUES (?, NOW(), 1)
            ON DUPLICATE KEY UPDATE
              hits = IF(window_started < NOW() - INTERVAL {$seconds} SECOND, 1, hits + 1),
              window_started = IF(window_started < NOW() - INTERVAL {$seconds} SECOND, NOW(), window_started)";
    $stmt = $pdo->prepare($sql);
    $stmt->execute([$key]);
    $read = $pdo->prepare('SELECT hits FROM rate_limit_buckets WHERE bucket_key = ?');
    $read->execute([$key]);
    return (int)$read->fetchColumn() <= $limit;
}

function requireJsonMethod(string $method): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== $method) {
        header('Allow: ' . $method);
        respond(['error' => 'Method not allowed.'], 405);
    }
}

function configureCors(): void
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin !== '') {
        $allowed = envValue('WEB_ORIGIN');
        if ($allowed === '') {
            $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
            $allowed = $scheme . '://' . ($_SERVER['HTTP_HOST'] ?? '');
        }
        if (!hash_equals($allowed, $origin)) {
            http_response_code(403);
            header('Content-Type: application/json; charset=utf-8');
            echo '{"error":"Request origin is not allowed."}';
            exit;
        }
        header('Access-Control-Allow-Origin: ' . $allowed);
        header('Access-Control-Allow-Credentials: true');
        header('Vary: Origin');
    }
    header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token, X-Setup-Token');
    header('Access-Control-Allow-Methods: GET, POST, PATCH, DELETE, OPTIONS');
    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

configureCors();
