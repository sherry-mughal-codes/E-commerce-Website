-- Run once on an existing store database before deploying the brand-aware product API.
ALTER TABLE products ADD COLUMN brand VARCHAR(120) NULL AFTER category_id;
