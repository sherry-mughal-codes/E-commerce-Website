-- Demo data seed for client review:
-- 5 categories, 15 watches across categories, 5 banners, 4 announcement lines, and COD + Advance payment methods

UPDATE site_settings
SET setting_value = CONCAT(
  'Free nationwide delivery on orders above PKR 15,000\n',
  'New Arrivals: 2026 Automatic & Chronograph Collection\n',
  'Cash on Delivery & Flexible Advance Payment Available\n',
  '2-Year Movement Warranty · Direct WhatsApp Concierge'
)
WHERE setting_key = 'announcement';

INSERT INTO site_settings (setting_key, setting_value)
VALUES (
  'announcement',
  CONCAT(
    'Free nationwide delivery on orders above PKR 15,000\n',
    'New Arrivals: 2026 Automatic & Chronograph Collection\n',
    'Cash on Delivery & Flexible Advance Payment Available\n',
    '2-Year Movement Warranty · Direct WhatsApp Concierge'
  )
)
ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value);

-- Categories (5 total)
UPDATE categories
SET name = 'Classic Dress', slug = 'classic-dress', description = 'Refined dress watches for formal occasions and everyday elegance.', image_url = 'http://localhost:8080/uploads/products/15139555fa76f717e6c6731fc43918a9d96e7357.png', sort_order = 1, is_active = 1
WHERE id = 1;

INSERT INTO categories (name, slug, description, image_url, sort_order, is_active) VALUES
  ('Automatic & Mechanical', 'automatic-mechanical', 'Self-winding mechanical movements crafted for longevity.', 'http://localhost:8080/uploads/products/172733ab998cd9d3f873b77f0c5207012a448c09.png', 2, 1),
  ('Chronograph & Sport', 'chronograph-sport', 'Precision multi-dial chronographs built for active wear.', 'http://localhost:8080/uploads/products/ffc08f454e313f6bda864d02d9bc2bda4bc555ad.png', 3, 1),
  ('Minimalist Everyday', 'minimalist-everyday', 'Clean, understated dials designed for effortless daily style.', 'http://localhost:8080/uploads/products/15139555fa76f717e6c6731fc43918a9d96e7357.png', 4, 1),
  ('Luxury Gold & Two-Tone', 'luxury-gold', 'Warm gold-tone and brushed two-tone statement timepieces.', 'http://localhost:8080/uploads/products/172733ab998cd9d3f873b77f0c5207012a448c09.png', 5, 1)
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  description = VALUES(description),
  image_url = VALUES(image_url),
  sort_order = VALUES(sort_order),
  is_active = 1;

-- Update existing 2 products with gallery_images & specifications
UPDATE products SET
  category_id = 1,
  brand = 'Seiko',
  price = 18500.00,
  compare_at_price = 22000.00,
  stock_quantity = 14,
  image_url = 'http://localhost:8080/uploads/products/15139555fa76f717e6c6731fc43918a9d96e7357.png',
  gallery_images = JSON_ARRAY(
    'http://localhost:8080/uploads/products/15139555fa76f717e6c6731fc43918a9d96e7357.png',
    'http://localhost:8080/uploads/products/172733ab998cd9d3f873b77f0c5207012a448c09.png',
    'http://localhost:8080/uploads/products/ffc08f454e313f6bda864d02d9bc2bda4bc555ad.png'
  ),
  specifications = JSON_ARRAY(
    JSON_OBJECT('label', 'Movement', 'value', 'Japanese Quartz'),
    JSON_OBJECT('label', 'Case Diameter', 'value', '40mm'),
    JSON_OBJECT('label', 'Case Material', 'value', '316L Stainless Steel'),
    JSON_OBJECT('label', 'Strap Material', 'value', 'Genuine Italian Leather'),
    JSON_OBJECT('label', 'Water Resistance', 'value', '50m (5 ATM)'),
    JSON_OBJECT('label', 'Warranty', 'value', '2 Years Store Warranty')
  ),
  is_active = 1
WHERE id = 1;

UPDATE products SET
  category_id = (SELECT id FROM categories WHERE slug = 'minimalist-everyday' LIMIT 1),
  brand = 'Tissot',
  price = 14900.00,
  compare_at_price = 17500.00,
  stock_quantity = 18,
  image_url = 'http://localhost:8080/uploads/products/ffc08f454e313f6bda864d02d9bc2bda4bc555ad.png',
  gallery_images = JSON_ARRAY(
    'http://localhost:8080/uploads/products/ffc08f454e313f6bda864d02d9bc2bda4bc555ad.png',
    'http://localhost:8080/uploads/products/15139555fa76f717e6c6731fc43918a9d96e7357.png',
    'http://localhost:8080/uploads/products/172733ab998cd9d3f873b77f0c5207012a448c09.png'
  ),
  specifications = JSON_ARRAY(
    JSON_OBJECT('label', 'Movement', 'value', 'Swiss Quartz'),
    JSON_OBJECT('label', 'Case Diameter', 'value', '38mm'),
    JSON_OBJECT('label', 'Dial Color', 'value', 'Ivory Matte'),
    JSON_OBJECT('label', 'Crystal', 'value', 'Sapphire Coated'),
    JSON_OBJECT('label', 'Water Resistance', 'value', '30m'),
    JSON_OBJECT('label', 'Warranty', 'value', '2 Years')
  ),
  is_active = 1
WHERE id = 2;

-- Add 13 more watches (total 15 across 5 categories)
INSERT INTO products (category_id, brand, name, slug, sku, description, price, compare_at_price, stock_quantity, image_url, gallery_images, specifications, is_active) VALUES
  (
    1, 'Orient', 'Bambino Heritage Dress', 'bambino-heritage-dress', 'WT-CD-002',
    'Domed crystal and sunray dial paired with a supple calfskin strap for formal evenings.',
    26500.00, 31000.00, 10,
    'http://localhost:8080/uploads/products/172733ab998cd9d3f873b77f0c5207012a448c09.png',
    JSON_ARRAY('http://localhost:8080/uploads/products/172733ab998cd9d3f873b77f0c5207012a448c09.png', 'http://localhost:8080/uploads/products/15139555fa76f717e6c6731fc43918a9d96e7357.png', 'http://localhost:8080/uploads/products/ffc08f454e313f6bda864d02d9bc2bda4bc555ad.png'),
    JSON_ARRAY(JSON_OBJECT('label', 'Movement', 'value', 'Automatic Cal. F6724'), JSON_OBJECT('label', 'Case Diameter', 'value', '40.5mm'), JSON_OBJECT('label', 'Crystal', 'value', 'Domed Mineral'), JSON_OBJECT('label', 'Water Resistance', 'value', '30m'), JSON_OBJECT('label', 'Warranty', 'value', '2 Years')),
    1
  ),
  (
    1, 'Citizen', 'Sovereign Slim Roman', 'sovereign-slim-roman', 'WT-CD-003',
    'Ultra-thin dress profile with crisp Roman numerals and brushed stainless steel lugs.',
    21000.00, 24500.00, 8,
    'http://localhost:8080/uploads/products/15139555fa76f717e6c6731fc43918a9d96e7357.png',
    JSON_ARRAY('http://localhost:8080/uploads/products/15139555fa76f717e6c6731fc43918a9d96e7357.png', 'http://localhost:8080/uploads/products/ffc08f454e313f6bda864d02d9bc2bda4bc555ad.png'),
    JSON_ARRAY(JSON_OBJECT('label', 'Movement', 'value', 'Eco-Drive Solar'), JSON_OBJECT('label', 'Case Diameter', 'value', '39mm'), JSON_OBJECT('label', 'Thickness', 'value', '7.2mm'), JSON_OBJECT('label', 'Water Resistance', 'value', '50m')),
    1
  ),
  (
    (SELECT id FROM categories WHERE slug = 'automatic-mechanical' LIMIT 1), 'Seiko', 'Presage Cocktail Automatic', 'presage-cocktail-automatic', 'WT-AM-001',
    'Exquisite textured dial with exhibition caseback revealing a 24-jewel automatic caliber.',
    54000.00, 62000.00, 6,
    'http://localhost:8080/uploads/products/172733ab998cd9d3f873b77f0c5207012a448c09.png',
    JSON_ARRAY('http://localhost:8080/uploads/products/172733ab998cd9d3f873b77f0c5207012a448c09.png', 'http://localhost:8080/uploads/products/15139555fa76f717e6c6731fc43918a9d96e7357.png', 'http://localhost:8080/uploads/products/ffc08f454e313f6bda864d02d9bc2bda4bc555ad.png'),
    JSON_ARRAY(JSON_OBJECT('label', 'Movement', 'value', 'Automatic 4R35 (41h Reserve)'), JSON_OBJECT('label', 'Case Diameter', 'value', '40.5mm'), JSON_OBJECT('label', 'Caseback', 'value', 'See-through Exhibition'), JSON_OBJECT('label', 'Water Resistance', 'value', '50m')),
    1
  ),
  (
    (SELECT id FROM categories WHERE slug = 'automatic-mechanical' LIMIT 1), 'Tissot', 'Gentleman Powermatic 80', 'gentleman-powermatic-80', 'WT-AM-002',
    'Versatile Swiss automatic with 80-hour power reserve and sapphire crystal.',
    68000.00, 75000.00, 4,
    'http://localhost:8080/uploads/products/15139555fa76f717e6c6731fc43918a9d96e7357.png',
    JSON_ARRAY('http://localhost:8080/uploads/products/15139555fa76f717e6c6731fc43918a9d96e7357.png', 'http://localhost:8080/uploads/products/172733ab998cd9d3f873b77f0c5207012a448c09.png'),
    JSON_ARRAY(JSON_OBJECT('label', 'Movement', 'value', 'Swiss Powermatic 80'), JSON_OBJECT('label', 'Case Diameter', 'value', '40mm'), JSON_OBJECT('label', 'Crystal', 'value', 'Scratch-Resistant Sapphire'), JSON_OBJECT('label', 'Water Resistance', 'value', '100m')),
    1
  ),
  (
    (SELECT id FROM categories WHERE slug = 'automatic-mechanical' LIMIT 1), 'Orient', 'Kamasu Diver Automatic', 'kamasu-diver-automatic', 'WT-AM-003',
    '200m diver automatic with unidirectional bezel, luminous markers, and solid steel bracelet.',
    39500.00, 44000.00, 9,
    'http://localhost:8080/uploads/products/ffc08f454e313f6bda864d02d9bc2bda4bc555ad.png',
    JSON_ARRAY('http://localhost:8080/uploads/products/ffc08f454e313f6bda864d02d9bc2bda4bc555ad.png', 'http://localhost:8080/uploads/products/172733ab998cd9d3f873b77f0c5207012a448c09.png'),
    JSON_ARRAY(JSON_OBJECT('label', 'Movement', 'value', 'In-House Automatic'), JSON_OBJECT('label', 'Case Diameter', 'value', '41.8mm'), JSON_OBJECT('label', 'Water Resistance', 'value', '200m Diver'), JSON_OBJECT('label', 'Crystal', 'value', 'Sapphire')),
    1
  ),
  (
    (SELECT id FROM categories WHERE slug = 'chronograph-sport' LIMIT 1), 'Casio', 'Edifice Sapphire Chrono', 'edifice-sapphire-chrono', 'WT-CS-001',
    'Precision 1/10th-second chronograph with tachymeter bezel and solid stainless links.',
    24500.00, 29000.00, 12,
    'http://localhost:8080/uploads/products/ffc08f454e313f6bda864d02d9bc2bda4bc555ad.png',
    JSON_ARRAY('http://localhost:8080/uploads/products/ffc08f454e313f6bda864d02d9bc2bda4bc555ad.png', 'http://localhost:8080/uploads/products/15139555fa76f717e6c6731fc43918a9d96e7357.png', 'http://localhost:8080/uploads/products/172733ab998cd9d3f873b77f0c5207012a448c09.png'),
    JSON_ARRAY(JSON_OBJECT('label', 'Movement', 'value', 'Quartz Chronograph'), JSON_OBJECT('label', 'Case Diameter', 'value', '43mm'), JSON_OBJECT('label', 'Water Resistance', 'value', '100m'), JSON_OBJECT('label', 'Strap', 'value', 'Brushed Stainless Steel')),
    1
  ),
  (
    (SELECT id FROM categories WHERE slug = 'chronograph-sport' LIMIT 1), 'Seiko', 'Speedtimer Panda Chrono', 'speedtimer-panda-chrono', 'WT-CS-002',
    'Iconic high-contrast panda sub-dials with solar quartz accuracy and tachymeter scale.',
    46000.00, 52000.00, 7,
    'http://localhost:8080/uploads/products/15139555fa76f717e6c6731fc43918a9d96e7357.png',
    JSON_ARRAY('http://localhost:8080/uploads/products/15139555fa76f717e6c6731fc43918a9d96e7357.png', 'http://localhost:8080/uploads/products/ffc08f454e313f6bda864d02d9bc2bda4bc555ad.png'),
    JSON_ARRAY(JSON_OBJECT('label', 'Movement', 'value', 'Solar V192'), JSON_OBJECT('label', 'Case Diameter', 'value', '39mm'), JSON_OBJECT('label', 'Crystal', 'value', 'Curved Sapphire'), JSON_OBJECT('label', 'Water Resistance', 'value', '100m')),
    1
  ),
  (
    (SELECT id FROM categories WHERE slug = 'chronograph-sport' LIMIT 1), 'Citizen', 'Promaster Nighthawk Chrono', 'promaster-nighthawk-chrono', 'WT-CS-003',
    'Aviation-inspired chronograph featuring slide-rule bezel and luminous hands.',
    34000.00, 38500.00, 11,
    'http://localhost:8080/uploads/products/172733ab998cd9d3f873b77f0c5207012a448c09.png',
    JSON_ARRAY('http://localhost:8080/uploads/products/172733ab998cd9d3f873b77f0c5207012a448c09.png', 'http://localhost:8080/uploads/products/ffc08f454e313f6bda864d02d9bc2bda4bc555ad.png'),
    JSON_ARRAY(JSON_OBJECT('label', 'Movement', 'value', 'Eco-Drive Chronograph'), JSON_OBJECT('label', 'Case Diameter', 'value', '42mm'), JSON_OBJECT('label', 'Water Resistance', 'value', '200m')),
    1
  ),
  (
    (SELECT id FROM categories WHERE slug = 'minimalist-everyday' LIMIT 1), 'Daniel Wellington', 'Nordic Mesh Minimal', 'nordic-mesh-minimal', 'WT-ME-002',
    'Featherlight Milanese mesh strap with eggshell dial for effortless daily wear.',
    12500.00, 15000.00, 20,
    'http://localhost:8080/uploads/products/15139555fa76f717e6c6731fc43918a9d96e7357.png',
    JSON_ARRAY('http://localhost:8080/uploads/products/15139555fa76f717e6c6731fc43918a9d96e7357.png', 'http://localhost:8080/uploads/products/172733ab998cd9d3f873b77f0c5207012a448c09.png'),
    JSON_ARRAY(JSON_OBJECT('label', 'Movement', 'value', 'Japanese Miyota Quartz'), JSON_OBJECT('label', 'Case Diameter', 'value', '38mm'), JSON_OBJECT('label', 'Strap', 'value', 'Stainless Mesh'), JSON_OBJECT('label', 'Water Resistance', 'value', '30m')),
    1
  ),
  (
    (SELECT id FROM categories WHERE slug = 'minimalist-everyday' LIMIT 1), 'Casio', 'Vintage Slate Minimalist', 'vintage-slate-minimalist', 'WT-ME-003',
    'Clean sunray slate dial with slim indices and quick-release leather band.',
    11800.00, 13900.00, 16,
    'http://localhost:8080/uploads/products/172733ab998cd9d3f873b77f0c5207012a448c09.png',
    JSON_ARRAY('http://localhost:8080/uploads/products/172733ab998cd9d3f873b77f0c5207012a448c09.png', 'http://localhost:8080/uploads/products/ffc08f454e313f6bda864d02d9bc2bda4bc555ad.png'),
    JSON_ARRAY(JSON_OBJECT('label', 'Movement', 'value', 'Quartz'), JSON_OBJECT('label', 'Case Diameter', 'value', '39mm'), JSON_OBJECT('label', 'Strap', 'value', 'Pebbled Leather'), JSON_OBJECT('label', 'Water Resistance', 'value', '50m')),
    1
  ),
  (
    (SELECT id FROM categories WHERE slug = 'luxury-gold' LIMIT 1), 'Tissot', 'PRX Gold PVD Edition', 'prx-gold-pvd-edition', 'WT-LG-001',
    'Integrated 1970s-inspired bracelet finished in warm brushed gold PVD.',
    49500.00, 56000.00, 5,
    'http://localhost:8080/uploads/products/172733ab998cd9d3f873b77f0c5207012a448c09.png',
    JSON_ARRAY('http://localhost:8080/uploads/products/172733ab998cd9d3f873b77f0c5207012a448c09.png', 'http://localhost:8080/uploads/products/15139555fa76f717e6c6731fc43918a9d96e7357.png', 'http://localhost:8080/uploads/products/ffc08f454e313f6bda864d02d9bc2bda4bc555ad.png'),
    JSON_ARRAY(JSON_OBJECT('label', 'Movement', 'value', 'Swiss Quartz ETA'), JSON_OBJECT('label', 'Case Diameter', 'value', '40mm'), JSON_OBJECT('label', 'Finish', 'value', 'Brushed Gold PVD'), JSON_OBJECT('label', 'Crystal', 'value', 'Sapphire'), JSON_OBJECT('label', 'Water Resistance', 'value', '100m')),
    1
  ),
  (
    (SELECT id FROM categories WHERE slug = 'luxury-gold' LIMIT 1), 'Seiko', 'Coutura Two-Tone Gold', 'coutura-two-tone-gold', 'WT-LG-002',
    'Sculpted two-tone steel and gold bracelet with sapphire crystal and date window.',
    32000.00, 36500.00, 8,
    'http://localhost:8080/uploads/products/15139555fa76f717e6c6731fc43918a9d96e7357.png',
    JSON_ARRAY('http://localhost:8080/uploads/products/15139555fa76f717e6c6731fc43918a9d96e7357.png', 'http://localhost:8080/uploads/products/172733ab998cd9d3f873b77f0c5207012a448c09.png'),
    JSON_ARRAY(JSON_OBJECT('label', 'Movement', 'value', 'Japanese Quartz'), JSON_OBJECT('label', 'Case Diameter', 'value', '41mm'), JSON_OBJECT('label', 'Crystal', 'value', 'Sapphire'), JSON_OBJECT('label', 'Water Resistance', 'value', '100m')),
    1
  ),
  (
    (SELECT id FROM categories WHERE slug = 'luxury-gold' LIMIT 1), 'Orient', 'Sun & Moon Rose Gold', 'sun-moon-rose-gold', 'WT-LG-003',
    'Romantic day-night complication framed in a warm rose-gold case and brown leather strap.',
    42500.00, 48000.00, 6,
    'http://localhost:8080/uploads/products/ffc08f454e313f6bda864d02d9bc2bda4bc555ad.png',
    JSON_ARRAY('http://localhost:8080/uploads/products/ffc08f454e313f6bda864d02d9bc2bda4bc555ad.png', 'http://localhost:8080/uploads/products/172733ab998cd9d3f873b77f0c5207012a448c09.png'),
    JSON_ARRAY(JSON_OBJECT('label', 'Movement', 'value', 'Automatic Day-Night'), JSON_OBJECT('label', 'Case Diameter', 'value', '41.5mm'), JSON_OBJECT('label', 'Crystal', 'value', 'Sapphire'), JSON_OBJECT('label', 'Water Resistance', 'value', '50m')),
    1
  )
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  brand = VALUES(brand),
  price = VALUES(price),
  compare_at_price = VALUES(compare_at_price),
  stock_quantity = VALUES(stock_quantity),
  image_url = VALUES(image_url),
  gallery_images = VALUES(gallery_images),
  specifications = VALUES(specifications),
  is_active = 1;

-- Ensure 5 banners exist using all 5 local banner images
INSERT INTO banners (eyebrow, title, body, image_url, button_label, button_url, sort_order, is_active)
SELECT 'NEW SEASON ARRIVALS', 'Crafted for every hour', 'Explore automatic, chronograph, and classic dress watches curated for lasting wear.', 'http://localhost:8080/uploads/banners/122dd613077eda3e60ad9a90c6ab111d71c275cf.png', 'Explore collection', '#collection', 3, 1
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE image_url LIKE '%122dd613077eda3e60ad9a90c6ab111d71c275cf%');

INSERT INTO banners (eyebrow, title, body, image_url, button_label, button_url, sort_order, is_active)
SELECT 'HERITAGE AUTOMATIC', 'Precision in motion', 'Self-winding mechanical timepieces designed to stay with you for decades.', 'http://localhost:8080/uploads/banners/472c888bc106bc7b9161ebe858eddd1194202817.png', 'Shop automatics', '#categories', 4, 1
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE image_url LIKE '%472c888bc106bc7b9161ebe858eddd1194202817%');

INSERT INTO banners (eyebrow, title, body, image_url, button_label, button_url, sort_order, is_active)
SELECT 'SIGNATURE GOLD & STEEL', 'Quiet confidence', 'Two-tone bracelets and brushed dials suited for both boardroom and evening.', 'http://localhost:8080/uploads/banners/c6d37093faaf53d01cab68c97a3936842cbf6082.png', 'View highlights', '#collection', 5, 1
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE image_url LIKE '%c6d37093faaf53d01cab68c97a3936842cbf6082%');

-- Add COD and 25% Advance payment methods alongside existing Jazz Cash
INSERT INTO payment_accounts (label, provider, payment_type, advance_percentage, account_title, account_number, instructions, whatsapp_number, sort_order, is_active)
SELECT 'Cash on Delivery', 'Cash on Delivery', 'cod', 0.00, 'Pay on Delivery', 'COD', 'Pay the full amount in cash when your watch arrives at your doorstep.', '923056064849', 2, 1
WHERE NOT EXISTS (SELECT 1 FROM payment_accounts WHERE payment_type = 'cod');

INSERT INTO payment_accounts (label, provider, payment_type, advance_percentage, account_title, account_number, instructions, whatsapp_number, sort_order, is_active)
SELECT 'Meezan Bank · 25% Advance', 'Meezan Bank', 'advance', 25.00, 'Shehryar Ahmad', '0214-0105-8899-12', 'Transfer 25% advance to confirm your order and pay the remaining 75% on delivery.', '923056064849', 3, 1
WHERE NOT EXISTS (SELECT 1 FROM payment_accounts WHERE provider = 'Meezan Bank');
