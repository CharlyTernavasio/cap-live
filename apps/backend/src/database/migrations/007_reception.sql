-- ----------------------------------------------------------------
-- RECEPTION ORDERS
-- ----------------------------------------------------------------
CREATE TYPE reception_status AS ENUM (
  'DRAFT', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'
);

CREATE TABLE reception_orders (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  order_number    TEXT NOT NULL,
  supplier        TEXT,
  notes           TEXT,
  status          reception_status NOT NULL DEFAULT 'DRAFT',
  location_id     UUID REFERENCES locations(id),
  expected_count  INTEGER DEFAULT 0,
  received_count  INTEGER DEFAULT 0,
  created_by      UUID REFERENCES users(id),
  started_at      TIMESTAMPTZ,
  completed_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, order_number)
);

CREATE TABLE reception_items (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reception_order_id  UUID NOT NULL REFERENCES reception_orders(id) ON DELETE CASCADE,
  product_id          UUID NOT NULL REFERENCES products(id),
  expected_quantity   INTEGER NOT NULL DEFAULT 0,
  received_quantity   INTEGER NOT NULL DEFAULT 0,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE reception_events (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reception_order_id  UUID NOT NULL REFERENCES reception_orders(id) ON DELETE CASCADE,
  asset_id            UUID REFERENCES assets(id),
  identifier_value    TEXT NOT NULL,
  identifier_type     TEXT NOT NULL,
  technology          TEXT NOT NULL,
  result              TEXT NOT NULL, -- NEW_ASSET / EXISTING_ASSET / UNKNOWN_PRODUCT / ALREADY_RECEIVED
  product_id          UUID REFERENCES products(id),
  serial_number       TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE SEQUENCE IF NOT EXISTS reception_number_seq START 1;

CREATE INDEX idx_reception_org    ON reception_orders(organization_id);
CREATE INDEX idx_reception_status ON reception_orders(status);
CREATE INDEX idx_reception_items  ON reception_items(reception_order_id);
CREATE INDEX idx_reception_events ON reception_events(reception_order_id);

CREATE TRIGGER trg_reception_updated_at
  BEFORE UPDATE ON reception_orders
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
