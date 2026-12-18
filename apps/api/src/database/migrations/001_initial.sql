BEGIN;

CREATE TABLE app_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text NOT NULL CHECK (length(username) BETWEEN 3 AND 80),
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX app_users_username_unique ON app_users (lower(username));

CREATE TABLE user_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX user_sessions_user_id_idx ON user_sessions(user_id);

CREATE TABLE supplier_systems (
  id text PRIMARY KEY,
  name text NOT NULL
);
INSERT INTO supplier_systems (id, name) VALUES
  ('ppg-envirobase', 'PPG Envirobase High Performance'),
  ('glasurit-90', 'BASF Glasurit 90 Line'),
  ('cromax-pro', 'Axalta Cromax Pro'),
  ('sikkens-autowave', 'Sikkens Autowave');

CREATE TABLE paint_references (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_brand text NOT NULL,
  oem_paint_code text NOT NULL,
  colour_name text NOT NULL,
  finish text NOT NULL CHECK (finish IN ('solid', 'metallic', 'pearl', 'mica', 'other')),
  lab_l double precision NOT NULL CHECK (lab_l BETWEEN 0 AND 100),
  lab_a double precision NOT NULL,
  lab_b double precision NOT NULL,
  source_url text NOT NULL,
  source_revision text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE supplier_formulas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_system_id text NOT NULL REFERENCES supplier_systems(id),
  paint_reference_id uuid NOT NULL REFERENCES paint_references(id),
  variant_code text NOT NULL,
  revision text NOT NULL,
  source_url text NOT NULL,
  verified_at timestamptz,
  UNIQUE (supplier_system_id, paint_reference_id, variant_code, revision)
);

CREATE TABLE formula_toners (
  formula_id uuid NOT NULL REFERENCES supplier_formulas(id) ON DELETE CASCADE,
  toner_code text NOT NULL,
  toner_name text NOT NULL,
  relative_parts numeric(14, 6) NOT NULL CHECK (relative_parts > 0),
  PRIMARY KEY (formula_id, toner_code)
);

CREATE TABLE work_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES app_users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX work_orders_owner_created_idx ON work_orders(owner_id, created_at DESC);

CREATE TABLE work_order_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  work_order_id uuid NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
  version integer NOT NULL CHECK (version > 0),
  vehicle_year integer NOT NULL CHECK (vehicle_year >= 1886),
  vehicle_brand text NOT NULL,
  vehicle_model text NOT NULL,
  country_code text NOT NULL CHECK (country_code ~ '^[A-Z]{2}$'),
  supplier_system_id text NOT NULL REFERENCES supplier_systems(id),
  selected_formula_id uuid REFERENCES supplier_formulas(id),
  analysis_result jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (work_order_id, version)
);

CREATE TABLE photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version_id uuid NOT NULL REFERENCES work_order_versions(id) ON DELETE CASCADE,
  storage_key text NOT NULL UNIQUE,
  mime_type text NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp')),
  file_bytes bigint NOT NULL CHECK (file_bytes > 0 AND file_bytes <= 10485760),
  ordinal integer NOT NULL CHECK (ordinal BETWEEN 1 AND 8),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (version_id, ordinal)
);

-- The future save service must atomically validate 3–8 photos and owner access.
-- Temporary rendered swatches have no persistence column.
COMMIT;
