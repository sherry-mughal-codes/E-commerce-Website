<?php
declare(strict_types=1);
require_once __DIR__ . '/../config.php';
try {
    $rows = db()->query("SELECT setting_key, setting_value FROM site_settings WHERE setting_key IN ('store_name','currency','shipping_fee','announcement','ga_measurement_id','social_tiktok','social_facebook','social_instagram','privacy_title','privacy_body','shipping_title','shipping_body','story_title','story_body')")->fetchAll();
    $settings = [];
    foreach ($rows as $row) $settings[$row['setting_key']] = $row['setting_value'];
    respond(['data' => $settings], 200, 'public, max-age=30, stale-while-revalidate=120');
} catch (Throwable $error) {
    error_log($error->getMessage());
    respond(['error' => 'Store settings are temporarily unavailable.'], 503);
}
