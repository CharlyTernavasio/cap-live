CREATE TABLE suppliers (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  name            TEXT NOT NULL,
  contact_name    TEXT,
  email           TEXT,
  phone           TEXT,
  tax_id          TEXT,
  address         TEXT,
  notes           TEXT,
  active          BOOLEAN NOT NULL DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, name)
);

CREATE TRIGGER trg_suppliers_updated_at
  BEFORE UPDATE ON suppliers
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX idx_suppliers_org ON suppliers(organization_id);

-- Migrate existing supplier text values to suppliers table
INSERT INTO suppliers (organization_id, name)
SELECT DISTINCT
  '00000000-0000-0000-0000-000000000001',
  supplier
FROM products
WHERE supplier IS NOT NULL AND supplier != ''
ON CONFLICT DO NOTHING;

-- Add supplier_id to products
ALTER TABLE products ADD COLUMN IF NOT EXISTS supplier_id UUID REFERENCES suppliers(id);

-- Link existing products to suppliers
UPDATE products p
SET supplier_id = s.id
FROM suppliers s
WHERE s.name = p.supplier
  AND s.organization_id = '00000000-0000-0000-0000-000000000001';

-- Add attributes_schema to product_categories
ALTER TABLE product_categories
  ADD COLUMN IF NOT EXISTS attributes_schema JSONB DEFAULT '[]'::jsonb;

-- Seed schemas por categoría común
UPDATE product_categories SET attributes_schema = '[
  {"key":"talle","label":"Talle","type":"select","options":["XS","S","M","L","XL","XXL","Único"]},
  {"key":"color","label":"Color","type":"text"},
  {"key":"material","label":"Material","type":"text"},
  {"key":"genero","label":"Género","type":"select","options":["Masculino","Femenino","Unisex"]}
]' WHERE LOWER(name) IN ('indumentaria','remeras','camisetas','ropa');

UPDATE product_categories SET attributes_schema = '[
  {"key":"talle","label":"Talle","type":"select","options":["35","36","37","38","39","40","41","42","43","44","45"]},
  {"key":"color","label":"Color","type":"text"},
  {"key":"material","label":"Material","type":"text"}
]' WHERE LOWER(name) IN ('calzado','zapatillas','zapatos');

UPDATE product_categories SET attributes_schema = '[
  {"key":"evento","label":"Evento","type":"text"},
  {"key":"distancia","label":"Distancia","type":"text"},
  {"key":"anio","label":"Año","type":"text"},
  {"key":"edicion","label":"Edición","type":"text"}
]' WHERE LOWER(name) IN ('medallas','medals');

UPDATE product_categories SET attributes_schema = '[
  {"key":"evento","label":"Evento","type":"text"},
  {"key":"tipo_acceso","label":"Tipo de acceso","type":"select","options":["General","VIP","Staff","Prensa","Artista"]},
  {"key":"zona","label":"Zona","type":"text"}
]' WHERE LOWER(name) IN ('credenciales','acreditaciones','pases');
