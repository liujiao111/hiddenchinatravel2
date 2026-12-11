BEGIN;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS legacy_reported_profit numeric(14,2);
COMMIT;
