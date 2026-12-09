ALTER TABLE products
  ADD COLUMN gallery_images JSON NULL AFTER image_url,
  ADD COLUMN specifications JSON NULL AFTER gallery_images;

ALTER TABLE payment_accounts
  ADD COLUMN payment_type VARCHAR(20) NOT NULL DEFAULT 'advance' AFTER provider,
  ADD COLUMN advance_percentage DECIMAL(5,2) NOT NULL DEFAULT 100.00 AFTER payment_type;

ALTER TABLE orders
  ADD COLUMN payment_type VARCHAR(20) NOT NULL DEFAULT 'advance' AFTER payment_account_id,
  ADD COLUMN advance_percentage DECIMAL(5,2) NOT NULL DEFAULT 100.00 AFTER payment_type,
  ADD COLUMN advance_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00 AFTER advance_percentage,
  ADD COLUMN remaining_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00 AFTER advance_amount;
