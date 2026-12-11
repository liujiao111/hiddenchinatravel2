BEGIN;
CREATE TABLE IF NOT EXISTS crm_login_limits (bucket bigint NOT NULL, client_hash text NOT NULL, attempts integer NOT NULL DEFAULT 1 CHECK (attempts BETWEEN 1 AND 7), PRIMARY KEY(bucket,client_hash));
CREATE INDEX IF NOT EXISTS crm_login_limits_bucket ON crm_login_limits(bucket);
COMMIT;
