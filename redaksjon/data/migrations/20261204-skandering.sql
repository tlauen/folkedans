-- Additiv utviding: eksisterande melodimeldingar får NULL og blir ikkje endra.
ALTER TABLE redaksjon.melody_feedback ADD COLUMN IF NOT EXISTS scansion jsonb;
