-- ----------------------------------------------------------------
-- SETTINGS & CONFIGURATION
-- ----------------------------------------------------------------

CREATE TABLE organization_settings (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) UNIQUE,
  logo_url        TEXT,
  primary_color   TEXT DEFAULT '#6366f1',
  enabled_verticals TEXT[] DEFAULT ARRAY['retail','sports','events','pharma','luxury','logistics','credentials','collectibles'],
  metadata_json   JSONB DEFAULT '{}',
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE product_categories (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  vertical        TEXT NOT NULL,
  name            TEXT NOT NULL,
  active          BOOLEAN NOT NULL DEFAULT true,
  sort_order      INTEGER DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, vertical, name)
);

CREATE INDEX idx_product_categories_org     ON product_categories(organization_id);
CREATE INDEX idx_product_categories_vertical ON product_categories(vertical);

-- Seed categorías por vertical
INSERT INTO organization_settings (organization_id) VALUES
  ('00000000-0000-0000-0000-000000000001');

INSERT INTO product_categories (organization_id, vertical, name, sort_order) VALUES
  -- Retail
  ('00000000-0000-0000-0000-000000000001', 'retail', 'Indumentaria', 1),
  ('00000000-0000-0000-0000-000000000001', 'retail', 'Calzado', 2),
  ('00000000-0000-0000-0000-000000000001', 'retail', 'Accesorios', 3),
  ('00000000-0000-0000-0000-000000000001', 'retail', 'Bolsos', 4),
  ('00000000-0000-0000-0000-000000000001', 'retail', 'Joyería', 5),
  -- Sports
  ('00000000-0000-0000-0000-000000000001', 'sports', 'Medallas', 1),
  ('00000000-0000-0000-0000-000000000001', 'sports', 'Kits', 2),
  ('00000000-0000-0000-0000-000000000001', 'sports', 'Credenciales', 3),
  ('00000000-0000-0000-0000-000000000001', 'sports', 'Pulseras', 4),
  ('00000000-0000-0000-0000-000000000001', 'sports', 'Trofeos', 5),
  ('00000000-0000-0000-0000-000000000001', 'sports', 'Remeras deportivas', 6),
  -- Events
  ('00000000-0000-0000-0000-000000000001', 'events', 'Merchandising', 1),
  ('00000000-0000-0000-0000-000000000001', 'events', 'Acceso VIP', 2),
  ('00000000-0000-0000-0000-000000000001', 'events', 'Coleccionable', 3),
  ('00000000-0000-0000-0000-000000000001', 'events', 'Pulsera', 4),
  -- Pharma
  ('00000000-0000-0000-0000-000000000001', 'pharma', 'Medicamentos', 1),
  ('00000000-0000-0000-0000-000000000001', 'pharma', 'Dispositivos médicos', 2),
  ('00000000-0000-0000-0000-000000000001', 'pharma', 'Insumos', 3),
  ('00000000-0000-0000-0000-000000000001', 'pharma', 'Suplementos', 4),
  -- Luxury
  ('00000000-0000-0000-0000-000000000001', 'luxury', 'Relojes', 1),
  ('00000000-0000-0000-0000-000000000001', 'luxury', 'Joyería', 2),
  ('00000000-0000-0000-0000-000000000001', 'luxury', 'Marroquinería', 3),
  ('00000000-0000-0000-0000-000000000001', 'luxury', 'Perfumes', 4),
  -- Logistics
  ('00000000-0000-0000-0000-000000000001', 'logistics', 'Caja', 1),
  ('00000000-0000-0000-0000-000000000001', 'logistics', 'Pallet', 2),
  ('00000000-0000-0000-0000-000000000001', 'logistics', 'Contenedor', 3),
  -- Credentials
  ('00000000-0000-0000-0000-000000000001', 'credentials', 'Credencial staff', 1),
  ('00000000-0000-0000-0000-000000000001', 'credentials', 'Pase VIP', 2),
  ('00000000-0000-0000-0000-000000000001', 'credentials', 'Acreditación prensa', 3),
  -- Collectibles
  ('00000000-0000-0000-0000-000000000001', 'collectibles', 'Figura', 1),
  ('00000000-0000-0000-0000-000000000001', 'collectibles', 'Card', 2),
  ('00000000-0000-0000-0000-000000000001', 'collectibles', 'Poster', 3),
  ('00000000-0000-0000-0000-000000000001', 'collectibles', 'Pin', 4);
