-- Add order tracking and internal finance fields; all monetary fields share the order currency.
-- NULL means unknown, not zero. Estimated profits are calculated by PostgreSQL.
BEGIN;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS country text NOT NULL DEFAULT '', ADD COLUMN IF NOT EXISTS trip_days integer CHECK (trip_days BETWEEN 1 AND 366), ADD COLUMN IF NOT EXISTS departure_date date, ADD COLUMN IF NOT EXISTS return_date date, ADD COLUMN IF NOT EXISTS source_override text NOT NULL DEFAULT '', ADD COLUMN IF NOT EXISTS internal_notes text NOT NULL DEFAULT '', ADD COLUMN IF NOT EXISTS ground_cost numeric(12,2) CHECK (ground_cost >= 0), ADD COLUMN IF NOT EXISTS extra_cost numeric(12,2) NOT NULL DEFAULT 0 CHECK (extra_cost >= 0), ADD COLUMN IF NOT EXISTS personal_profit_mode text NOT NULL DEFAULT 'fixed' CHECK (personal_profit_mode IN ('fixed','ratio')), ADD COLUMN IF NOT EXISTS personal_profit_fixed numeric(14,2), ADD COLUMN IF NOT EXISTS personal_profit_ratio numeric(5,2) CHECK (personal_profit_ratio BETWEEN 0 AND 100), ADD COLUMN IF NOT EXISTS actual_profit numeric(14,2), ADD COLUMN IF NOT EXISTS actual_personal_profit numeric(14,2), ADD COLUMN IF NOT EXISTS settled_on date, ADD COLUMN IF NOT EXISTS booked_at timestamptz;

ALTER TABLE leads ADD CONSTRAINT leads_trip_dates_check CHECK (departure_date IS NULL OR return_date IS NULL OR (return_date >= departure_date AND return_date - departure_date < 366));

ALTER TABLE leads ADD COLUMN IF NOT EXISTS effective_trip_days integer GENERATED ALWAYS AS (CASE WHEN departure_date IS NOT NULL AND return_date IS NOT NULL THEN return_date - departure_date + 1 ELSE trip_days END) STORED;

ALTER TABLE leads ADD COLUMN IF NOT EXISTS total_profit numeric(14,2) GENERATED ALWAYS AS (CASE WHEN quote_amount IS NOT NULL AND ground_cost IS NOT NULL THEN quote_amount - ground_cost - extra_cost END) STORED;

ALTER TABLE leads ADD COLUMN IF NOT EXISTS personal_profit numeric(14,2) GENERATED ALWAYS AS (CASE WHEN personal_profit_mode='ratio' THEN round((quote_amount - ground_cost - extra_cost) * personal_profit_ratio / 100,2) ELSE personal_profit_fixed END) STORED;

ALTER TABLE leads DROP CONSTRAINT leads_category_check, ADD CONSTRAINT leads_category_check CHECK(category IN ('travel','business','spam','review','invalid'));

ALTER TABLE leads DROP CONSTRAINT leads_status_check, ADD CONSTRAINT leads_status_check CHECK(status IN ('new','following','quote_pending','quoted','payment_pending','booked','in_progress','completed','paused','lost','cancelled'));

CREATE INDEX IF NOT EXISTS crm_leads_departure_date ON leads(departure_date);

CREATE INDEX IF NOT EXISTS crm_leads_booked_at ON leads(booked_at);

CREATE INDEX IF NOT EXISTS crm_leads_settled_on ON leads(settled_on);
COMMIT;
