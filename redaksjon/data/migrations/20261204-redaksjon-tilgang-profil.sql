-- Eksisterande kontoar hadde tilgang til begge redaksjonane. Det blir bevart éin gong.
ALTER TABLE redaksjon.editors ADD COLUMN IF NOT EXISTS sites text[];
UPDATE redaksjon.editors SET sites=ARRAY['folkedans','balladearkivet'] WHERE sites IS NULL;
ALTER TABLE redaksjon.editors ALTER COLUMN sites SET DEFAULT ARRAY['balladearkivet'];
ALTER TABLE redaksjon.editors ALTER COLUMN sites SET NOT NULL;
ALTER TABLE redaksjon.editors ADD COLUMN IF NOT EXISTS can_publish_folkedans boolean;
UPDATE redaksjon.editors SET can_publish_folkedans=(role='admin' OR (can_publish AND 'source'=ANY(domains))) WHERE can_publish_folkedans IS NULL;
ALTER TABLE redaksjon.editors ALTER COLUMN can_publish_folkedans SET DEFAULT false;
ALTER TABLE redaksjon.editors ALTER COLUMN can_publish_folkedans SET NOT NULL;
DO $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conname='editors_sites_check' AND conrelid='redaksjon.editors'::regclass) THEN
  ALTER TABLE redaksjon.editors ADD CONSTRAINT editors_sites_check CHECK(cardinality(sites) BETWEEN 1 AND 2 AND sites <@ ARRAY['folkedans','balladearkivet']::text[]);
 END IF;
END $$;
-- Berre ein tidsavgrensa e-postflytting per redaktør. Rå token blir aldri lagra.
CREATE TABLE IF NOT EXISTS redaksjon.editor_email_changes (
 editor_id uuid PRIMARY KEY REFERENCES redaksjon.editors(id),
 old_email text NOT NULL,new_email text UNIQUE NOT NULL,
 token_hash text UNIQUE NOT NULL CHECK(token_hash ~ '^[a-f0-9]{64}$'),
 expires_at timestamptz NOT NULL,created_at timestamptz NOT NULL DEFAULT now()
);
