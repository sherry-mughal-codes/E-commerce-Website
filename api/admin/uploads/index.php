<?php
declare(strict_types=1);
require_once __DIR__ . '/../../config.php';
$adminId = requireAdmin();
requireJsonMethod('POST');
requireCsrf();

try {
    if (!rateLimit('admin-upload:' . $adminId, 40, 3600)) respond(['error' => 'Upload limit reached. Try again later.'], 429);
    $file = $_FILES['image'] ?? null;
    $kind = (string)($_POST['kind'] ?? 'products');
    if (!in_array($kind, ['products', 'banners', 'categories', 'branding'], true)) respond(['error' => 'Choose a valid image type.'], 422);
    if (!$file || !is_array($file) || ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) respond(['error' => 'Choose an image file to upload.'], 422);
    if ((int)$file['size'] < 1 || (int)$file['size'] > 8 * 1024 * 1024 || !is_uploaded_file($file['tmp_name'])) respond(['error' => 'Images must be smaller than 8 MB.'], 413);
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($file['tmp_name']);
    $extensions = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
    if (!isset($extensions[$mime])) respond(['error' => 'Use a JPEG, PNG, or WebP image.'], 415);
    $dimensions = @getimagesize($file['tmp_name']);
    if (!$dimensions || $dimensions[0] > 10000 || $dimensions[1] > 10000 || ($dimensions[0] * $dimensions[1]) > 40000000) respond(['error' => 'This image is too large to process.'], 422);

    $root = rtrim(envValue('UPLOADS_DIR') ?: dirname(__DIR__, 3) . '/uploads', DIRECTORY_SEPARATOR);
    $directory = $root . DIRECTORY_SEPARATOR . $kind;
    if (!is_dir($directory) && !mkdir($directory, 0755, true) && !is_dir($directory)) throw new RuntimeException('Upload directory could not be created.');
    $filename = bin2hex(random_bytes(20)) . '.' . $extensions[$mime];
    if (!move_uploaded_file($file['tmp_name'], $directory . DIRECTORY_SEPARATOR . $filename)) throw new RuntimeException('Image could not be saved.');
    $base = rtrim(envValue('UPLOADS_PUBLIC_BASE_URL') ?: '/uploads', '/');
    respond(['data' => ['url' => $base . '/' . $kind . '/' . $filename]], 201);
} catch (Throwable $error) {
    error_log($error->getMessage());
    respond(['error' => 'Image upload is temporarily unavailable.'], 503);
}
