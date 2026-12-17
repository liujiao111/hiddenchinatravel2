BEGIN;
CREATE TABLE IF NOT EXISTS conversion_events (
  event_id text NOT NULL,
  platform text NOT NULL CHECK(platform IN ('ga4','google_ads','microsoft_ads')),
  event_name text NOT NULL CHECK(event_name='qualify_lead'),
  intake_id uuid NOT NULL REFERENCES enquiry_intakes(id),
  crm_lead_id uuid NOT NULL REFERENCES leads(id),
  ref text NOT NULL,
  qualified_at timestamptz NOT NULL,
  attribution jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL CHECK(status IN ('pending','awaiting_config','manual_ready','skipped','sending','submitted','uncertain','failed','expired')),
  reason text NOT NULL DEFAULT '',
  attempts integer NOT NULL DEFAULT 0,
  next_run_at timestamptz NOT NULL DEFAULT now(),
  lease_token uuid,
  lease_until timestamptz,
  submitted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(event_id,platform),
  UNIQUE(intake_id,event_name,platform)
);
CREATE INDEX IF NOT EXISTS conversion_events_due ON conversion_events(platform,status,next_run_at);
COMMIT;
