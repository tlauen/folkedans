ALTER TABLE redaksjon.source_links ADD COLUMN IF NOT EXISTS target_revision integer NOT NULL DEFAULT 1;
CREATE TABLE IF NOT EXISTS redaksjon.source_link_votes (
 link_id text NOT NULL REFERENCES redaksjon.source_links(id),
 target_revision integer NOT NULL, voter_hash text NOT NULL,
 rating text NOT NULL CHECK(rating IN ('yes','no')), updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(link_id,target_revision,voter_hash)
);
