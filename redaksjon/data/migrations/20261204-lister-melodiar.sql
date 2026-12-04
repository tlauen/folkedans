CREATE TABLE IF NOT EXISTS redaksjon.dance_rows (
 id uuid PRIMARY KEY, category text NOT NULL CHECK(category IN ('songdans','turdans','songleik','bygdedans','runddans','dans1900')),
 data jsonb NOT NULL,version integer NOT NULL DEFAULT 1,active boolean NOT NULL DEFAULT true
);
CREATE TABLE IF NOT EXISTS redaksjon.dance_sources (
 category text PRIMARY KEY,url text NOT NULL,enabled boolean NOT NULL DEFAULT true,last_sync timestamptz,error text NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS redaksjon.dance_imports (
 category text NOT NULL,source_key text NOT NULL,row_id uuid REFERENCES redaksjon.dance_rows(id),
 baseline jsonb NOT NULL,missing boolean NOT NULL DEFAULT false,PRIMARY KEY(category,source_key)
);
CREATE TABLE IF NOT EXISTS redaksjon.dance_proposals (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), row_id uuid REFERENCES redaksjon.dance_rows(id), category text NOT NULL,
 action text NOT NULL CHECK(action IN ('create','edit','delete')),data jsonb NOT NULL,base jsonb NOT NULL DEFAULT '{}',
 base_version integer NOT NULL DEFAULT 0,source text NOT NULL CHECK(source IN ('editor','google')),
 dedupe text UNIQUE,reason text NOT NULL DEFAULT '',author_id uuid REFERENCES redaksjon.editors(id),
 status text NOT NULL DEFAULT 'new' CHECK(status IN ('new','approved','rejected')),decision text NOT NULL DEFAULT '',
 created_at timestamptz NOT NULL DEFAULT now(),reviewed_at timestamptz,reviewer_id uuid REFERENCES redaksjon.editors(id)
);
CREATE INDEX IF NOT EXISTS dance_open ON redaksjon.dance_proposals(status,created_at);
ALTER TABLE redaksjon.melody_tracks ALTER COLUMN active_revision DROP NOT NULL;
ALTER TABLE redaksjon.melody_tracks ADD COLUMN IF NOT EXISTS instrument text NOT NULL DEFAULT 'piano' CHECK(instrument IN ('piano','violin'));
ALTER TABLE redaksjon.melody_tracks ADD COLUMN IF NOT EXISTS source_label text NOT NULL DEFAULT '';
ALTER TABLE redaksjon.melody_tracks ADD COLUMN IF NOT EXISTS source_url text NOT NULL DEFAULT '';
ALTER TABLE redaksjon.melody_tracks ADD COLUMN IF NOT EXISTS contributor text NOT NULL DEFAULT '';
ALTER TABLE redaksjon.melody_tracks ADD COLUMN IF NOT EXISTS generation jsonb;
CREATE TABLE IF NOT EXISTS redaksjon.dance_melody_links (
 row_id uuid REFERENCES redaksjon.dance_rows(id),group_id text NOT NULL,PRIMARY KEY(row_id,group_id)
);

ALTER TABLE redaksjon.dance_imports ADD COLUMN IF NOT EXISTS generation integer NOT NULL DEFAULT 0;
CREATE TABLE IF NOT EXISTS redaksjon.dance_publication_state (
 id integer PRIMARY KEY CHECK(id=1),live_revision text NOT NULL DEFAULT '',live_at timestamptz,commit_sha text NOT NULL DEFAULT ''
);
INSERT INTO redaksjon.dance_publication_state(id) VALUES(1) ON CONFLICT DO NOTHING;
