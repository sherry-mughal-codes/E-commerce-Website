<?php
declare(strict_types=1);
require_once __DIR__ . '/../../config.php';
$adminId = requireAdmin();

try {
    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') {
        $rows = db()->query('SELECT setting_key, setting_value FROM site_settings')->fetchAll();
        $settings = [];
        foreach ($rows as $row) $settings[$row['setting_key']] = $row['setting_value'];
        respond(['data' => $settings]);
    }
    requireJsonMethod('POST');
    requireCsrf();
    $data = requestJson();
    $storeName = trim((string)($data['store_name'] ?? ''));
    $currency = strtoupper(trim((string)($data['currency'] ?? '')));
    $shippingFee = filter_var($data['shipping_fee'] ?? null, FILTER_VALIDATE_FLOAT);
    $announcement = trim((string)($data['announcement'] ?? ''));
    $contactWhatsapp = trim((string)($data['contact_whatsapp'] ?? ''));
    if (strlen($contactWhatsapp) > 40) respond(['error' => 'Contact number is too long.'], 422);
    $rawProvinceFees = $data['province_shipping_fees'] ?? '{}';
    if (is_string($rawProvinceFees)) {
        $decodedFees = json_decode($rawProvinceFees, true);
        $rawProvinceFees = is_array($decodedFees) ? $decodedFees : [];
    }
    $cleanProvinceFees = [];
    if (is_array($rawProvinceFees)) {
        foreach ($rawProvinceFees as $prov => $feeVal) {
            if (is_array($feeVal)) {
                $pName = trim((string)($feeVal['province'] ?? ''));
                $pFee = filter_var($feeVal['fee'] ?? null, FILTER_VALIDATE_FLOAT);
            } else {
                $pName = trim((string)$prov);
                $pFee = filter_var($feeVal, FILTER_VALIDATE_FLOAT);
            }
            if ($pName === '' || $pFee === false || $pFee < 0 || $pFee > 100000000) continue;
            $cleanProvinceFees[textExcerpt($pName, 0, 100)] = number_format((float)$pFee, 2, '.', '');
        }
    }
    $provinceFeesJson = json_encode($cleanProvinceFees, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $gaId = strtoupper(trim((string)($data['ga_measurement_id'] ?? '')));
    $storeLogoUrl = trim((string)($data['store_logo_url'] ?? ''));
    if (strlen($storeLogoUrl) > 2048 || !validImageReference($storeLogoUrl)) {
        respond(['error' => 'Choose a valid store logo image URL.'], 422);
    }
    $pageContent = [];
    foreach (['privacy_title' => 180, 'privacy_body' => 12000, 'shipping_title' => 180, 'shipping_body' => 12000, 'contact_title' => 180, 'contact_body' => 12000, 'story_title' => 240, 'story_body' => 4000] as $key => $maxLength) {
        $value = trim((string)($data[$key] ?? ''));
        if (strlen($value) > $maxLength) respond(['error' => 'One of the store page fields is too long.'], 422);
        $pageContent[$key] = $value;
    }
    $social = [];
    foreach (['social_tiktok', 'social_facebook', 'social_instagram'] as $key) {
        $url = trim((string)($data[$key] ?? ''));
        $scheme = strtolower((string)parse_url($url, PHP_URL_SCHEME));
        if (strlen($url) > 500 || ($url !== '' && (filter_var($url, FILTER_VALIDATE_URL) === false || !in_array($scheme, ['http', 'https'], true)))) {
            respond(['error' => 'Enter a valid TikTok, Facebook, or Instagram profile URL.'], 422);
        }
        $social[$key] = $url;
    }
    $announcementLines = array_values(array_filter(array_map('trim', preg_split('/\r?\n/', $announcement) ?: []), static fn(string $line): bool => $line !== ''));
    $announcement = implode("\n", $announcementLines);
    if (strlen($storeName) < 2 || strlen($storeName) > 100 || !preg_match('/^[A-Z]{3}$/', $currency) || $shippingFee === false || $shippingFee < 0 || $shippingFee > 100000000 || strlen($announcement) > 2000 || ($gaId !== '' && !preg_match('/^G-[A-Z0-9]{4,20}$/', $gaId))) {
        respond(['error' => 'Check the store name, currency, delivery fee, announcement, and Analytics ID.'], 422);
    }
    $pdo = db();
    $save = $pdo->prepare('INSERT INTO site_settings (setting_key, setting_value, updated_by_admin) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value), updated_by_admin=VALUES(updated_by_admin)');
    $values = ['store_name' => $storeName, 'store_logo_url' => $storeLogoUrl, 'currency' => $currency, 'shipping_fee' => number_format($shippingFee, 2, '.', ''), 'province_shipping_fees' => $provinceFeesJson, 'announcement' => $announcement, 'contact_whatsapp' => $contactWhatsapp, 'ga_measurement_id' => $gaId] + $social + $pageContent;
    foreach ($values as $key => $value) $save->execute([$key, $value, $adminId]);
    $audit = $pdo->prepare('INSERT INTO admin_audit_log (admin_id, action, entity_type) VALUES (?, ?, ?)');
    $audit->execute([$adminId, 'site.settings.updated', 'site_settings']);
    respond(['data' => $values]);
} catch (Throwable $error) {
    error_log($error->getMessage());
    respond(['error' => 'Store settings could not be saved.'], 409);
}
