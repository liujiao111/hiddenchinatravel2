CREATE TABLE IF NOT EXISTS contact_events (
 ref text PRIMARY KEY CHECK (ref ~ '^HCT-[0-9]{8}-[A-F0-9]{16}$'),
 channel text NOT NULL CHECK (channel IN ('email','whatsapp','wechat','form')),
 event_type text NOT NULL CHECK (event_type IN ('email_click','email_address_copy','whatsapp_click_unconfirmed','whatsapp_id_copy','wechat_id_copy','qr_view','qr_download','qr_link_open','form_submitted')),
 visitor_id uuid,
 parent_ref text CHECK (parent_ref IS NULL OR parent_ref ~ '^HCT-[0-9]{8}-[A-F0-9]{16}$'),
 captured_at timestamptz NOT NULL,
 received_at timestamptz NOT NULL DEFAULT now(),
 conversion_page text NOT NULL,
 cta_location text NOT NULL,
 first_source text NOT NULL,
 last_source text NOT NULL,
 record jsonb NOT NULL CHECK (jsonb_typeof(record)='object')
);
CREATE INDEX IF NOT EXISTS contact_events_time ON contact_events(captured_at DESC,ref);
CREATE INDEX IF NOT EXISTS contact_events_channel_time ON contact_events(channel,captured_at DESC);
CREATE INDEX IF NOT EXISTS contact_events_visitor_time ON contact_events(visitor_id,captured_at DESC) WHERE visitor_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS contact_events_parent ON contact_events(parent_ref) WHERE parent_ref IS NOT NULL;
CREATE TABLE IF NOT EXISTS contact_event_limits (bucket bigint NOT NULL, client_hash text NOT NULL, attempts int NOT NULL CHECK (attempts > 0), PRIMARY KEY(bucket,client_hash));
