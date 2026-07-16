-- ----------------------------------------------------------------
-- PRODUCT STOCK FIELDS
-- ----------------------------------------------------------------
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS brand         TEXT,
  ADD COLUMN IF NOT EXISTS supplier      TEXT,
  ADD COLUMN IF NOT EXISTS barcode       TEXT,
  ADD COLUMN IF NOT EXISTS cost_price    NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS sale_price    NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS min_stock     INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS unit          TEXT DEFAULT 'unidad',
  ADD COLUMN IF NOT EXISTS country_of_origin TEXT,
  ADD COLUMN IF NOT EXISTS internal_notes    TEXT;

CREATE INDEX idx_products_barcode ON products(barcode) WHERE barcode IS NOT NULL;
