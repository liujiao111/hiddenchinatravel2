-- Apply to development first; production only after preview acceptance.
BEGIN;
CREATE TABLE IF NOT EXISTS leads (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 intake_key text NOT NULL UNIQUE,
 channel text NOT NULL CHECK (channel IN ('form','email','whatsapp','wechat','manual')),
 category text NOT NULL DEFAULT 'review' CHECK (category IN ('travel','business','spam','review')),
 status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','following','quote_pending','quoted','payment_pending','booked','completed','paused','lost','cancelled')),
 name text NOT NULL DEFAULT '', email text NOT NULL DEFAULT '', whatsapp text NOT NULL DEFAULT '',
 travel_timing text NOT NULL DEFAULT '', party text NOT NULL DEFAULT '', service text NOT NULL DEFAULT '',
 requirements text NOT NULL DEFAULT '', summary text NOT NULL DEFAULT '', next_action text NOT NULL DEFAULT '',
 owner text NOT NULL DEFAULT '', followup_date date, quote_amount numeric(12,2) CHECK (quote_amount >= 0),
 currency text NOT NULL DEFAULT 'CNY' CHECK (currency IN ('CNY','USD','EUR','GBP','JPY','MYR','SGD','AUD','THB')),
 payment_status text NOT NULL DEFAULT 'unknown' CHECK (payment_status IN ('unknown','unpaid','deposit_confirmed','paid_confirmed')),
 details jsonb NOT NULL DEFAULT '{}'::jsonb, ai_status text NOT NULL DEFAULT 'pending' CHECK (ai_status IN ('pending','processing','done','failed','skipped')),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS lead_activities (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), lead_id uuid NOT NULL REFERENCES leads(id), kind text NOT NULL CHECK (kind IN ('intake','note','update','ai')), body text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE IF NOT EXISTS lead_refs (ref text PRIMARY KEY CHECK (ref ~ '^HCT-[0-9]{8}-[A-F0-9]{16}$'), lead_id uuid NOT NULL REFERENCES leads(id), attribution jsonb, created_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE IF NOT EXISTS crm_jobs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), lead_id uuid NOT NULL REFERENCES leads(id), kind text NOT NULL CHECK (kind IN ('classify','notify')), status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','running','done','failed')), attempts integer NOT NULL DEFAULT 0, next_run_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(lead_id,kind));

CREATE INDEX IF NOT EXISTS crm_leads_status_updated ON leads(category,status,updated_at DESC);

CREATE INDEX IF NOT EXISTS crm_leads_email ON leads(lower(email));

CREATE INDEX IF NOT EXISTS crm_leads_followup ON leads(followup_date);

CREATE INDEX IF NOT EXISTS crm_activities_lead ON lead_activities(lead_id,created_at DESC);

CREATE INDEX IF NOT EXISTS crm_refs_lead ON lead_refs(lead_id);

CREATE INDEX IF NOT EXISTS crm_jobs_due ON crm_jobs(status,next_run_at);
COMMIT;
