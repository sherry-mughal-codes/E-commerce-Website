ALTER TABLE payment_accounts
  ADD COLUMN account_name VARCHAR(160) NULL AFTER account_title;

INSERT INTO site_settings (setting_key, setting_value)
VALUES ('contact_whatsapp', '03056064849')
ON DUPLICATE KEY UPDATE setting_key = VALUES(setting_key);
