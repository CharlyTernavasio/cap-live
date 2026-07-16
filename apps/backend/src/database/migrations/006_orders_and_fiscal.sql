-- ----------------------------------------------------------------
-- FISCAL DATA IN PARTIES
-- ----------------------------------------------------------------
ALTER TABLE parties
  ADD COLUMN IF NOT EXISTS tax_id        TEXT,
  ADD COLUMN IF NOT EXISTS tax_condition TEXT DEFAULT 'CONSUMIDOR_FINAL',
  ADD COLUMN IF NOT EXISTS legal_name    TEXT,
  ADD COLUMN IF NOT EXISTS tax_address   TEXT;

-- ----------------------------------------------------------------
-- ORDERS
-- ----------------------------------------------------------------
CREATE TYPE order_status  AS ENUM ('DRAFT','CONFIRMED','PROCESSING','SHIPPED','DELIVERED','CANCELLED');
CREATE TYPE order_channel AS ENUM ('RETAIL','WHOLESALE','ONLINE','INTERNAL');
CREATE TYPE invoice_type  AS ENUM ('A','B','C','E','NONE');

CREATE TABLE orders (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  order_number    TEXT NOT NULL,
  party_id        UUID REFERENCES parties(id),
  channel         order_channel NOT NULL DEFAULT 'RETAIL',
  status          order_status  NOT NULL DEFAULT 'DRAFT',
  invoice_type    invoice_type  NOT NULL DEFAULT 'B',
  location_id     UUID REFERENCES locations(id),
  net_amount      NUMERIC(12,2) DEFAULT 0,
  tax_amount      NUMERIC(12,2) DEFAULT 0,
  total_amount    NUMERIC(12,2) DEFAULT 0,
  notes           TEXT,
  sale_notes      TEXT,
  created_by      UUID REFERENCES users(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, order_number)
);

CREATE TABLE order_items (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id    UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES products(id),
  quantity    INTEGER NOT NULL DEFAULT 1,
  unit_price  NUMERIC(10,2) DEFAULT 0,
  subtotal    NUMERIC(12,2) DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE order_assets (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id   UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  asset_id   UUID NOT NULL REFERENCES assets(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (order_id, asset_id)
);

CREATE INDEX idx_orders_org     ON orders(organization_id);
CREATE INDEX idx_orders_party   ON orders(party_id);
CREATE INDEX idx_orders_status  ON orders(status);
CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_order_assets_order ON order_assets(order_id);

CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Sequence para order numbers
CREATE SEQUENCE IF NOT EXISTS order_number_seq START 1;
