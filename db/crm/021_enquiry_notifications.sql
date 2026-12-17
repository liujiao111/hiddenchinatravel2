BEGIN;
CREATE TABLE IF NOT EXISTS enquiry_rule_daily (
  day date NOT NULL,
  source text NOT NULL,
  reason text NOT NULL,
  hits bigint NOT NULL DEFAULT 0 CHECK(hits>=0),
  PRIMARY KEY(day,source,reason)
);
CREATE TABLE IF NOT EXISTS enquiry_internal_notifications (
  notification_key text PRIMARY KEY,
  subject text NOT NULL,
  body text NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  first_attempt_at timestamptz,
  next_run_at timestamptz NOT NULL DEFAULT now(),
  lease_token uuid,
  lease_until timestamptz,
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS enquiry_internal_notifications_due ON enquiry_internal_notifications(next_run_at) WHERE sent_at IS NULL;
COMMIT;
