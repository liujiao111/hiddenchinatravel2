ALTER TABLE leads ADD COLUMN IF NOT EXISTS followup_channel text NOT NULL DEFAULT '' CHECK (followup_channel IN ('','whatsapp','email','wechat'));
