-- Additive, fail-closed for existing staff. Admin is independent of this table.
BEGIN;
ALTER TABLE crm_users ADD COLUMN IF NOT EXISTS menu_permissions jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE crm_users ADD COLUMN IF NOT EXISTS finance_access boolean NOT NULL DEFAULT false;
ALTER TABLE crm_users ADD COLUMN IF NOT EXISTS export_access boolean NOT NULL DEFAULT false;
COMMIT;
