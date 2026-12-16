BEGIN;
ALTER TABLE crm_users ADD COLUMN IF NOT EXISTS own_records_only boolean NOT NULL DEFAULT false;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS assigned_to text;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS assigned_at timestamptz;
CREATE INDEX IF NOT EXISTS leads_assigned_to_idx ON leads(assigned_to);
-- Existing free text owner remains unchanged. Explicit administrator assignment replaces legacy ownership.
COMMIT;
