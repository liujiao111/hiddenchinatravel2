BEGIN;
-- Staging inbox is separate from sales leads. No customer, conversion or email
-- side effects are made until an intake has an approved business intent.
CREATE TABLE IF NOT EXISTS enquiry_intakes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  intake_key text NOT NULL UNIQUE,
  content_hash text NOT NULL,
  payload jsonb NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','classifying','review','rejected','ready','delivering','delivered')),
  intent text CHECK (intent IN ('travel_enquiry','business_partnership','customer_support','unsolicited_promotion','malicious_spam','uncertain')),
  reason text NOT NULL DEFAULT '',
  evidence text NOT NULL DEFAULT '',
  classification_attempts integer NOT NULL DEFAULT 0,
  delivery_attempts integer NOT NULL DEFAULT 0,
  first_delivery_at timestamptz,
  next_run_at timestamptz NOT NULL DEFAULT now(),
  lease_token uuid,
  lease_until timestamptz,
  crm_lead_id uuid REFERENCES leads(id),
  reviewed_by text,
  reviewed_at timestamptz,
  review_history jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS enquiry_intakes_due ON enquiry_intakes(status,next_run_at,lease_until);
CREATE INDEX IF NOT EXISTS enquiry_intakes_created ON enquiry_intakes(created_at DESC);
COMMIT;
