<?php
declare(strict_types=1);
require_once __DIR__ . '/api/config.php';
header('Content-Type: text/plain; charset=utf-8');
$base = rtrim(envValue('PUBLIC_SITE_URL') ?: '', '/');
echo "User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /account\nDisallow: /cart\nDisallow: /checkout\n";
if ($base) echo 'Sitemap: ' . $base . "/sitemap.xml\n";
