CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE asset_status AS ENUM ('CREATED','IN_STOCK','ASSIGNED','SOLD','ACTIVE','LOST','DAMAGED','RETIRED');
CREATE TYPE identifier_type AS ENUM ('RFID_EPC','NFC_UID','QR_CODE','BARCODE','SERIAL_NUMBER','BLE_BEACON');
CREATE TYPE input_source_type AS ENUM ('MOCK','CSV','RFID_READER','NFC_READER','QR_SCANNER','BARCODE_SCANNER','MOBILE_APP');
CREATE TYPE connection_type AS ENUM ('SIMULATED','FILE','USB','BLUETOOTH','HID_KEYBOARD','SDK','HTTP','WEBSOCKET');
CREATE TYPE read_technology AS ENUM ('RFID','NFC','QR','BARCODE','MANUAL');
CREATE TYPE location_type AS ENUM ('WAREHOUSE','BOX','STORE','EVENT_VENUE','STAND','CHECKPOINT','SPORT_ZONE','CUSTOMER');
CREATE TYPE inventory_session_status AS ENUM ('OPEN','PROCESSING','CLOSED','CANCELLED');
CREATE TYPE inventory_event_type AS ENUM ('CREATED','RECEIVED','SCANNED','MOVED','SOLD','RETURNED','MISSING','FOUND','DAMAGED','ASSIGNED_TO_EVENT');
CREATE TYPE party_type AS ENUM ('CUSTOMER','FAN','ATHLETE','STAFF','ORGANIZATION','SPONSOR','OPERATOR');
CREATE TYPE ownership_type AS ENUM ('OWNER','ASSIGNED_TO','BORROWED_BY','REGISTERED_TO','CLAIMED_BY');
CREATE TYPE campaign_type AS ENUM ('CONCERT','SPORT_EVENT','RACE','RETAIL_DROP','BRAND_ACTIVATION','LOYALTY_PROGRAM','PRODUCT_LAUNCH');
CREATE TYPE campaign_asset_role AS ENUM ('MERCHANDISE','ACCESS_PASS','MEDAL','KIT','COLLECTIBLE','REWARD');
CREATE TYPE engagement_event_type AS ENUM ('NFC_TAP','QR_SCAN','WELCOME_VIEWED','CONTENT_UNLOCKED','REWARD_CLAIMED','CHECKPOINT_REACHED','AUTHENTICATED','PROFILE_LINKED','GAME_ACTION');
CREATE TYPE engagement_channel AS ENUM ('NFC','QR','WEB','MOBILE','RFID','MANUAL');
CREATE TYPE reward_type AS ENUM ('DISCOUNT','CONTENT','BADGE','POINTS','ACCESS','CERTIFICATE','COLLECTIBLE');

CREATE TABLE organizations (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  slug          TEXT NOT NULL UNIQUE,
  metadata_json JSONB DEFAULT '{}',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE products (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  sku             TEXT NOT NULL,
  name            TEXT NOT NULL,
  description     TEXT,
  category        TEXT,
  vertical        TEXT,
  attributes_json JSONB DEFAULT '{}',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, sku)
);
CREATE INDEX idx_products_org      ON products(organization_id);
CREATE INDEX idx_products_vertical ON products(vertical);

CREATE TABLE locations (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id    UUID NOT NULL REFERENCES organizations(id),
  location_type      location_type NOT NULL,
  name               TEXT NOT NULL,
  description        TEXT,
  parent_location_id UUID REFERENCES locations(id),
  metadata_json      JSONB DEFAULT '{}',
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_locations_org    ON locations(organization_id);
CREATE INDEX idx_locations_parent ON locations(parent_location_id);

CREATE TABLE assets (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id          UUID NOT NULL REFERENCES products(id),
  serial_number       TEXT,
  status              asset_status NOT NULL DEFAULT 'CREATED',
  current_location_id UUID REFERENCES locations(id),
  metadata_json       JSONB DEFAULT '{}',
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_assets_product  ON assets(product_id);
CREATE INDEX idx_assets_status   ON assets(status);
CREATE INDEX idx_assets_location ON assets(current_location_id);

CREATE TABLE asset_identifiers (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id         UUID NOT NULL REFERENCES assets(id),
  identifier_type  identifier_type NOT NULL,
  identifier_value TEXT NOT NULL,
  active           BOOLEAN NOT NULL DEFAULT true,
  metadata_json    JSONB DEFAULT '{}',
  assigned_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (identifier_type, identifier_value)
);
CREATE INDEX idx_identifiers_asset  ON asset_identifiers(asset_id);
CREATE INDEX idx_identifiers_lookup ON asset_identifiers(identifier_type, identifier_value) WHERE active = true;

CREATE TABLE input_sources (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_type     input_source_type NOT NULL,
  name            TEXT NOT NULL,
  vendor          TEXT,
  model           TEXT,
  connection_type connection_type NOT NULL DEFAULT 'SIMULATED',
  metadata_json   JSONB DEFAULT '{}',
  active          BOOLEAN NOT NULL DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE read_events (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  input_source_id         UUID REFERENCES input_sources(id),
  technology              read_technology NOT NULL,
  identifier_type         identifier_type NOT NULL,
  identifier_value        TEXT NOT NULL,
  asset_id                UUID REFERENCES assets(id),
  location_id             UUID REFERENCES locations(id),
  read_at                 TIMESTAMPTZ NOT NULL,
  signal_strength         INTEGER,
  raw_payload_json        JSONB DEFAULT '{}',
  normalized_payload_json JSONB DEFAULT '{}',
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_read_events_asset      ON read_events(asset_id);
CREATE INDEX idx_read_events_source     ON read_events(input_source_id);
CREATE INDEX idx_read_events_read_at    ON read_events(read_at DESC);
CREATE INDEX idx_read_events_identifier ON read_events(identifier_type, identifier_value);

CREATE TABLE inventory_sessions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  location_id     UUID REFERENCES locations(id),
  started_by      TEXT,
  started_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at        TIMESTAMPTZ,
  status          inventory_session_status NOT NULL DEFAULT 'OPEN',
  notes           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_inv_sessions_org      ON inventory_sessions(organization_id);
CREATE INDEX idx_inv_sessions_location ON inventory_sessions(location_id);
CREATE INDEX idx_inv_sessions_status   ON inventory_sessions(status);

CREATE TABLE inventory_events (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id             UUID NOT NULL REFERENCES assets(id),
  inventory_session_id UUID REFERENCES inventory_sessions(id),
  event_type           inventory_event_type NOT NULL,
  location_id          UUID REFERENCES locations(id),
  source               TEXT,
  metadata_json        JSONB DEFAULT '{}',
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_inv_events_asset   ON inventory_events(asset_id);
CREATE INDEX idx_inv_events_session ON inventory_events(inventory_session_id);

CREATE TABLE parties (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  party_type         party_type NOT NULL,
  name               TEXT NOT NULL,
  email              TEXT,
  phone              TEXT,
  external_reference TEXT,
  metadata_json      JSONB DEFAULT '{}',
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_parties_email ON parties(email);
CREATE INDEX idx_parties_type  ON parties(party_type);

CREATE TABLE asset_ownerships (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id       UUID NOT NULL REFERENCES assets(id),
  party_id       UUID NOT NULL REFERENCES parties(id),
  ownership_type ownership_type NOT NULL,
  started_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at       TIMESTAMPTZ,
  active         BOOLEAN NOT NULL DEFAULT true,
  metadata_json  JSONB DEFAULT '{}'
);
CREATE INDEX idx_ownerships_asset ON asset_ownerships(asset_id) WHERE active = true;
CREATE INDEX idx_ownerships_party ON asset_ownerships(party_id);

CREATE TABLE campaigns (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  campaign_type   campaign_type NOT NULL,
  name            TEXT NOT NULL,
  description     TEXT,
  start_date      TIMESTAMPTZ,
  end_date        TIMESTAMPTZ,
  location_id     UUID REFERENCES locations(id),
  metadata_json   JSONB DEFAULT '{}',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_campaigns_org  ON campaigns(organization_id);
CREATE INDEX idx_campaigns_type ON campaigns(campaign_type);

CREATE TABLE campaign_assets (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id   UUID NOT NULL REFERENCES campaigns(id),
  asset_id      UUID NOT NULL REFERENCES assets(id),
  role          campaign_asset_role NOT NULL,
  metadata_json JSONB DEFAULT '{}',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (campaign_id, asset_id)
);
CREATE INDEX idx_campaign_assets_campaign ON campaign_assets(campaign_id);
CREATE INDEX idx_campaign_assets_asset    ON campaign_assets(asset_id);

CREATE TABLE engagement_events (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id      UUID NOT NULL REFERENCES assets(id),
  party_id      UUID REFERENCES parties(id),
  campaign_id   UUID REFERENCES campaigns(id),
  event_type    engagement_event_type NOT NULL,
  channel       engagement_channel NOT NULL,
  metadata_json JSONB DEFAULT '{}',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_engagement_asset    ON engagement_events(asset_id);
CREATE INDEX idx_engagement_party    ON engagement_events(party_id);
CREATE INDEX idx_engagement_campaign ON engagement_events(campaign_id);
CREATE INDEX idx_engagement_created  ON engagement_events(created_at DESC);

CREATE TABLE rewards (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES campaigns(id),
  name        TEXT NOT NULL,
  description TEXT,
  reward_type reward_type NOT NULL,
  rules_json  JSONB DEFAULT '{}',
  active      BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_rewards_campaign ON rewards(campaign_id);

CREATE TABLE reward_claims (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reward_id     UUID NOT NULL REFERENCES rewards(id),
  party_id      UUID NOT NULL REFERENCES parties(id),
  asset_id      UUID REFERENCES assets(id),
  claimed_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  metadata_json JSONB DEFAULT '{}'
);
CREATE INDEX idx_reward_claims_reward ON reward_claims(reward_id);
CREATE INDEX idx_reward_claims_party  ON reward_claims(party_id);

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_products_updated_at      BEFORE UPDATE ON products      FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_assets_updated_at        BEFORE UPDATE ON assets        FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_organizations_updated_at BEFORE UPDATE ON organizations FOR EACH ROW EXECUTE FUNCTION set_updated_at();
