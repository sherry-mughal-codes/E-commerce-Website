<?php
declare(strict_types=1);

function smtpRead($socket, array $expected): string
{
    $response = '';
    do {
        $line = fgets($socket, 515);
        if ($line === false) throw new RuntimeException('Mail server closed the connection.');
        $response .= $line;
    } while (isset($line[3]) && $line[3] === '-');
    $code = (int)substr($response, 0, 3);
    if (!in_array($code, $expected, true)) throw new RuntimeException('Mail server returned an unexpected response.');
    return $response;
}

function smtpCommand($socket, string $command, array $expected): string
{
    fwrite($socket, $command . "\r\n");
    return smtpRead($socket, $expected);
}

function sendPlainEmail(string $to, string $subject, string $message): bool
{
    $from = envValue('MAIL_FROM_ADDRESS') ?: '';
    $name = envValue('MAIL_FROM_NAME') ?: 'Store Support';
    if (!$from || !filter_var($from, FILTER_VALIDATE_EMAIL) || !filter_var($to, FILTER_VALIDATE_EMAIL)) {
        error_log('Mail sender is not configured with a valid address.');
        return false;
    }

    $host = trim((string)envValue('SMTP_HOST'));
    if ($host === '') {
        $safeName = str_replace(["\r", "\n", '"'], ['', '', ''], $name);
        $headers = ['MIME-Version: 1.0', 'Content-Type: text/plain; charset=UTF-8', 'From: "' . $safeName . '" <' . $from . '>', 'Reply-To: ' . $from];
        return mail($to, '=?UTF-8?B?' . base64_encode($subject) . '?=', $message, implode("\r\n", $headers), '-f' . $from);
    }

    $port = (int)(envValue('SMTP_PORT') ?: 587);
    $security = strtolower(trim((string)envValue('SMTP_SECURITY')));
    $user = (string)envValue('SMTP_USERNAME');
    $password = (string)envValue('SMTP_PASSWORD');
    $transport = $security === 'ssl' ? 'ssl://' . $host : 'tcp://' . $host;
    $socket = @stream_socket_client($transport . ':' . $port, $errno, $errstr, 12, STREAM_CLIENT_CONNECT);
    if (!$socket) { error_log('SMTP connection failed: ' . $errstr); return false; }
    stream_set_timeout($socket, 12);
    try {
        smtpRead($socket, [220]);
        $hello = preg_replace('/[^A-Za-z0-9.-]/', '', (string)(parse_url(envValue('PUBLIC_SITE_URL') ?: '', PHP_URL_HOST) ?: 'store.local'));
        smtpCommand($socket, 'EHLO ' . $hello, [250]);
        if ($security === 'tls') {
            smtpCommand($socket, 'STARTTLS', [220]);
            if (!stream_socket_enable_crypto($socket, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) throw new RuntimeException('Could not establish secure mail transport.');
            smtpCommand($socket, 'EHLO ' . $hello, [250]);
        }
        if ($user !== '') {
            smtpCommand($socket, 'AUTH LOGIN', [334]);
            smtpCommand($socket, base64_encode($user), [334]);
            smtpCommand($socket, base64_encode($password), [235]);
        }
        smtpCommand($socket, 'MAIL FROM:<' . $from . '>', [250]);
        smtpCommand($socket, 'RCPT TO:<' . $to . '>', [250, 251]);
        smtpCommand($socket, 'DATA', [354]);
        $safeName = str_replace(["\r", "\n", '"'], ['', '', ''], $name);
        $hostName = preg_replace('/[^A-Za-z0-9.-]/', '', (string)(parse_url(envValue('PUBLIC_SITE_URL') ?: '', PHP_URL_HOST) ?: 'store.local'));
        $headers = [
            'Date: ' . gmdate('D, d M Y H:i:s') . ' +0000',
            'From: "' . $safeName . '" <' . $from . '>',
            'To: <' . $to . '>',
            'Subject: =?UTF-8?B?' . base64_encode($subject) . '?=',
            'Message-ID: <' . bin2hex(random_bytes(12)) . '@' . $hostName . '>',
            'MIME-Version: 1.0',
            'Content-Type: text/plain; charset=UTF-8',
            'Content-Transfer-Encoding: 8bit',
        ];
        $body = implode("\r\n", $headers) . "\r\n\r\n" . str_replace(["\r\n", "\r", "\n"], "\r\n", $message);
        $body = preg_replace('/(?m)^\./', '..', $body);
        fwrite($socket, $body . "\r\n.\r\n");
        smtpRead($socket, [250]);
        smtpCommand($socket, 'QUIT', [221]);
        fclose($socket);
        return true;
    } catch (Throwable $error) {
        error_log('SMTP delivery failed: ' . $error->getMessage());
        fclose($socket);
        return false;
    }
}
