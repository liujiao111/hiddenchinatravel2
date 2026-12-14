-- Apply to development first; production only after preview acceptance.
BEGIN;
CREATE TABLE IF NOT EXISTS crm_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text NOT NULL UNIQUE CHECK (username ~ '^[a-z0-9][a-z0-9_.-]{2,39}$' AND username <> 'admin'),
  display_name text NOT NULL CHECK (length(display_name) BETWEEN 1 AND 100),
  password_hash text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS crm_sessions (
  token_hash text PRIMARY KEY,
  user_id uuid REFERENCES crm_users(id),
  admin_binding text,
  expires_at timestamptz NOT NULL,
  CHECK ((user_id IS NULL) = (admin_binding IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS crm_sessions_user ON crm_sessions(user_id);
CREATE INDEX IF NOT EXISTS crm_sessions_expiry ON crm_sessions(expires_at);
CREATE TABLE IF NOT EXISTS crm_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor text NOT NULL,
  action text NOT NULL,
  target_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS crm_audit_logs_target ON crm_audit_logs(target_id,created_at DESC);
COMMIT;
