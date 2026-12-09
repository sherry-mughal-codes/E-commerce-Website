-- Expanded demo seed:
-- 10 categories, 21 watches, Online payment method, and 100 demo orders

INSERT INTO categories (name, slug, description, image_url, sort_order, is_active) VALUES
  ('Diver & Marine', 'diver-marine', 'Water-resistant dive watches engineered for depth and durability.', 'http://localhost:8080/uploads/products/ffc08f454e313f6bda864d02d9bc2bda4bc555ad.png', 6, 1),
  ('Pilot & Aviation', 'pilot-aviation', 'High-legibility aviation timepieces with bold numerals.', 'http://localhost:8080/uploads/products/15139555fa76f717e6c6731fc43918a9d96e7357.png', 7, 1),
  ('Vintage Heritage', 'vintage-heritage', 'Retro-inspired silhouettes with warm dials and classic proportions.', 'http://localhost:8080/uploads/products/172733ab998cd9d3f873b77f0c5207012a448c09.png', 8, 1),
  ('Leather Strap Classics', 'leather-strap', 'Supple hand-stitched leather straps paired with timeless dials.', 'http://localhost:8080/uploads/products/15139555fa76f717e6c6731fc43918a9d96e7357.png', 9, 1),
  ('Steel Bracelet Editions', 'steel-bracelet', 'Solid brushed and polished stainless steel link watches.', 'http://localhost:8080/uploads/products/ffc08f454e313f6bda864d02d9bc2bda4bc555ad.png', 10, 1)
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  description = VALUES(description),
  image_url = VALUES(image_url),
  sort_order = VALUES(sort_order),
  is_active = 1;

-- Add 6 more watches (bringing total from 15 to 21 across the 10 categories)
INSERT INTO products (category_id, brand, name, slug, sku, description, price, compare_at_price, stock_quantity, image_url, gallery_images, specifications, is_active) VALUES
  (
    (SELECT id FROM categories WHERE slug = 'diver-marine' LIMIT 1), 'Seiko', 'Prospex Turtle 200M', 'prospex-turtle-200m', 'WT-DM-001',
    'Iconic cushion-case 200m diver watch with luminous bezel pip and automatic movement.',
    52000.00, 58000.00, 9,
    'http://localhost:8080/uploads/products/ffc08f454e313f6bda864d02d9bc2bda4bc555ad.png',
    JSON_ARRAY('http://localhost:8080/uploads/products/ffc08f454e313f6bda864d02d9bc2bda4bc555ad.png', 'http://localhost:8080/uploads/products/15139555fa76f717e6c6731fc43918a9d96e7357.png'),
    JSON_ARRAY(JSON_OBJECT('label', 'Movement', 'value', 'Automatic 4R36'), JSON_OBJECT('label', 'Case Diameter', 'value', '45mm'), JSON_OBJECT('label', 'Water Resistance', 'value', '200m ISO Diver')),
    1
  ),
  (
    (SELECT id FROM categories WHERE slug = 'pilot-aviation' LIMIT 1), 'Citizen', 'Skyhawk A-T Chronograph', 'skyhawk-at-chronograph', 'WT-PA-001',
    'Multi-function aviation watch with slide-rule bezel and sapphire glass.',
    44500.00, 49500.00, 7,
    'http://localhost:8080/uploads/products/15139555fa76f717e6c6731fc43918a9d96e7357.png',
    JSON_ARRAY('http://localhost:8080/uploads/products/15139555fa76f717e6c6731fc43918a9d96e7357.png', 'http://localhost:8080/uploads/products/172733ab998cd9d3f873b77f0c5207012a448c09.png'),
    JSON_ARRAY(JSON_OBJECT('label', 'Movement', 'value', 'Eco-Drive'), JSON_OBJECT('label', 'Case Diameter', 'value', '44mm'), JSON_OBJECT('label', 'Water Resistance', 'value', '200m')),
    1
  ),
  (
    (SELECT id FROM categories WHERE slug = 'vintage-heritage' LIMIT 1), 'Tissot', 'Heritage Visodate 1957', 'heritage-visodate-1957', 'WT-VH-001',
    'Mid-century curved dial with day-date display and vintage Milanese strap.',
    47000.00, 53000.00, 5,
    'http://localhost:8080/uploads/products/172733ab998cd9d3f873b77f0c5207012a448c09.png',
    JSON_ARRAY('http://localhost:8080/uploads/products/172733ab998cd9d3f873b77f0c5207012a448c09.png', 'http://localhost:8080/uploads/products/ffc08f454e313f6bda864d02d9bc2bda4bc555ad.png'),
    JSON_ARRAY(JSON_OBJECT('label', 'Movement', 'value', 'Swiss Quartz'), JSON_OBJECT('label', 'Case Diameter', 'value', '40mm'), JSON_OBJECT('label', 'Crystal', 'value', 'Domed Sapphire')),
    1
  ),
  (
    (SELECT id FROM categories WHERE slug = 'leather-strap' LIMIT 1), 'Orient', 'Monarch Mechanical Leather', 'monarch-mechanical-leather', 'WT-LS-001',
    'Hand-wound mechanical watch with Breguet-style numerals and alligator-grain leather.',
    29500.00, 34000.00, 11,
    'http://localhost:8080/uploads/products/15139555fa76f717e6c6731fc43918a9d96e7357.png',
    JSON_ARRAY('http://localhost:8080/uploads/products/15139555fa76f717e6c6731fc43918a9d96e7357.png', 'http://localhost:8080/uploads/products/172733ab998cd9d3f873b77f0c5207012a448c09.png'),
    JSON_ARRAY(JSON_OBJECT('label', 'Movement', 'value', 'Hand-Wound Mechanical'), JSON_OBJECT('label', 'Case Diameter', 'value', '40mm'), JSON_OBJECT('label', 'Strap', 'value', 'Genuine Leather')),
    1
  ),
  (
    (SELECT id FROM categories WHERE slug = 'steel-bracelet' LIMIT 1), 'Casio', 'Oceanus Integrated Steel', 'oceanus-integrated-steel', 'WT-SB-001',
    'Brushed integrated steel bracelet with deep navy sunray dial and sapphire crystal.',
    27500.00, 32000.00, 14,
    'http://localhost:8080/uploads/products/ffc08f454e313f6bda864d02d9bc2bda4bc555ad.png',
    JSON_ARRAY('http://localhost:8080/uploads/products/ffc08f454e313f6bda864d02d9bc2bda4bc555ad.png', 'http://localhost:8080/uploads/products/15139555fa76f717e6c6731fc43918a9d96e7357.png'),
    JSON_ARRAY(JSON_OBJECT('label', 'Movement', 'value', 'Japanese Quartz'), JSON_OBJECT('label', 'Case Diameter', 'value', '40.5mm'), JSON_OBJECT('label', 'Bracelet', 'value', 'Solid Stainless Steel')),
    1
  ),
  (
    (SELECT id FROM categories WHERE slug = 'steel-bracelet' LIMIT 1), 'Seiko', '5 Sports Field Steel', 'seiko-5-sports-field-steel', 'WT-SB-002',
    'Rugged everyday automatic field watch on a solid three-link stainless steel bracelet.',
    36000.00, 41000.00, 10,
    'http://localhost:8080/uploads/products/172733ab998cd9d3f873b77f0c5207012a448c09.png',
    JSON_ARRAY('http://localhost:8080/uploads/products/172733ab998cd9d3f873b77f0c5207012a448c09.png', 'http://localhost:8080/uploads/products/ffc08f454e313f6bda864d02d9bc2bda4bc555ad.png'),
    JSON_ARRAY(JSON_OBJECT('label', 'Movement', 'value', 'Automatic 4R36'), JSON_OBJECT('label', 'Case Diameter', 'value', '39.4mm'), JSON_OBJECT('label', 'Water Resistance', 'value', '100m')),
    1
  )
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  price = VALUES(price),
  stock_quantity = VALUES(stock_quantity),
  image_url = VALUES(image_url),
  gallery_images = VALUES(gallery_images),
  specifications = VALUES(specifications),
  is_active = 1;

-- Add an Online Payment demo method
INSERT INTO payment_accounts (label, provider, payment_type, advance_percentage, account_title, account_name, account_number, instructions, whatsapp_number, sort_order, is_active)
SELECT 'SadaPay - Online Payment', 'SadaPay', 'online', 100.00, 'H.A Timepieces', 'Shehryar Ahmad', '03056064849', 'Transfer via SadaPay or Raast and share screenshot on WhatsApp for instant dispatch.', '923056064849', 4, 1
WHERE NOT EXISTS (SELECT 1 FROM payment_accounts WHERE payment_type = 'online');

-- Seed 100 demo orders via stored procedure
DROP PROCEDURE IF EXISTS seed_demo_orders;
DELIMITER $$
CREATE PROCEDURE seed_demo_orders()
BEGIN
  DECLARE i INT DEFAULT 1;
  DECLARE existing_count INT DEFAULT 0;
  DECLARE ord_num VARCHAR(32);
  DECLARE cust_name VARCHAR(160);
  DECLARE cust_phone VARCHAR(40);
  DECLARE p_status VARCHAR(32);
  DECLARE o_status VARCHAR(32);
  DECLARE prod_id BIGINT UNSIGNED;
  DECLARE prod_name VARCHAR(180);
  DECLARE prod_sku VARCHAR(80);
  DECLARE prod_price DECIMAL(12,2);

  SELECT COUNT(*) INTO existing_count FROM orders;
  WHILE existing_count + i <= 100 DO
    SET ord_num = CONCAT('WT2612', LPAD(existing_count + i, 4, '0'));
    SET cust_name = ELT(((i - 1) % 10) + 1, 'Ali Raza', 'Hamza Tariq', 'Usman Khan', 'Zainab Malik', 'Ayesha Noor', 'Bilal Ahmed', 'Saad Farooq', 'Hira Siddiqui', 'Omar Sheikh', 'Fatima Zahra');
    SET cust_phone = CONCAT('030', LPAD((1000000 + i * 7919) % 9999999, 8, '0'));
    SET p_status = ELT(((i - 1) % 4) + 1, 'confirmed', 'proof_submitted', 'awaiting_proof', 'confirmed');
    SET o_status = ELT(((i - 1) % 4) + 1, 'delivered', 'shipped', 'processing', 'pending');

    SELECT id, name, sku, price INTO prod_id, prod_name, prod_sku, prod_price
    FROM products WHERE is_active = 1 ORDER BY ((id + i) % 21), id LIMIT 1;

    INSERT INTO orders (
      order_number, customer_name, customer_email, customer_phone, shipping_address,
      subtotal, shipping_amount, total, payment_account_id, payment_type, advance_percentage,
      advance_amount, remaining_amount, payment_status, order_status, inventory_committed, created_at
    ) VALUES (
      ord_num,
      cust_name,
      CONCAT(LOWER(REPLACE(cust_name, ' ', '.')), i, '@gmail.com'),
      cust_phone,
      JSON_OBJECT('address', CONCAT('House ', i, ', Block B'), 'city', ELT(((i - 1) % 5) + 1, 'Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Multan'), 'region', 'Punjab', 'country', 'Pakistan'),
      prod_price,
      0.00,
      prod_price,
      1,
      'advance',
      100.00,
      prod_price,
      0.00,
      p_status,
      o_status,
      TRUE,
      DATE_SUB(NOW(), INTERVAL i HOUR)
    );

    INSERT INTO order_items (order_id, product_id, product_name, product_sku, unit_price, quantity)
    VALUES (LAST_INSERT_ID(), prod_id, prod_name, prod_sku, prod_price, 1);

    SET i = i + 1;
  END WHILE;
END$$
DELIMITER ;
CALL seed_demo_orders();
DROP PROCEDURE IF EXISTS seed_demo_orders;
