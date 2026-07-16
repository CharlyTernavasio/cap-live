-- ----------------------------------------------------------------
-- VERTICALS — administrable
-- ----------------------------------------------------------------

CREATE TABLE verticals (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  slug            TEXT NOT NULL,
  name            TEXT NOT NULL,
  icon            TEXT NOT NULL DEFAULT '◈',
  active          BOOLEAN NOT NULL DEFAULT true,
  sort_order      INTEGER DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, slug)
);

CREATE INDEX idx_verticals_org ON verticals(organization_id);

CREATE TRIGGER trg_verticals_updated_at
  BEFORE UPDATE ON verticals FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Seed verticales iniciales
INSERT INTO verticals (organization_id, slug, name, icon, sort_order) VALUES
  ('00000000-0000-0000-0000-000000000001', 'retail',       'Retail / Moda',          '👕', 1),
  ('00000000-0000-0000-0000-000000000001', 'sports',       'Sports / Competencias',   '🏆', 2),
  ('00000000-0000-0000-0000-000000000001', 'events',       'Eventos / Recitales',     '🎵', 3),
  ('00000000-0000-0000-0000-000000000001', 'pharma',       'Farmacia',                '💊', 4),
  ('00000000-0000-0000-0000-000000000001', 'luxury',       'Lujo',                    '💎', 5),
  ('00000000-0000-0000-0000-000000000001', 'logistics',    'Logística',               '📦', 6),
  ('00000000-0000-0000-0000-000000000001', 'credentials',  'Credenciales',            '🪪', 7),
  ('00000000-0000-0000-0000-000000000001', 'collectibles', 'Coleccionables',          '🎖', 8);
