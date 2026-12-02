CREATE SCHEMA IF NOT EXISTS redaksjon;
SET search_path TO redaksjon;
CREATE TABLE IF NOT EXISTS editors (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text UNIQUE NOT NULL CHECK(email=lower(email)),
 name text NOT NULL, role text NOT NULL DEFAULT 'editor' CHECK(role IN ('admin','editor')),
 domains text[] NOT NULL DEFAULT ARRAY['person','source','place'],can_publish boolean NOT NULL DEFAULT false,
 active boolean NOT NULL DEFAULT true,created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS entities (
 id text PRIMARY KEY,kind text NOT NULL CHECK(kind IN ('person','source','place')),label text NOT NULL,
 aliases jsonb NOT NULL DEFAULT '[]',details jsonb NOT NULL DEFAULT '{}',version integer NOT NULL DEFAULT 1,
 public_path text NOT NULL DEFAULT '',active boolean NOT NULL DEFAULT true,merged_into text REFERENCES entities(id),
 edited boolean NOT NULL DEFAULT false
);
CREATE TABLE IF NOT EXISTS records (id text PRIMARY KEY,title text NOT NULL,url text NOT NULL,metadata jsonb NOT NULL);
CREATE TABLE IF NOT EXISTS record_links (
 record_id text REFERENCES records(id),role text NOT NULL,entity_id text REFERENCES entities(id),
 original_entity_id text REFERENCES entities(id),raw text NOT NULL DEFAULT '',PRIMARY KEY(record_id,role)
);
CREATE INDEX IF NOT EXISTS links_entity ON record_links(entity_id);
CREATE TABLE IF NOT EXISTS changes (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),kind text NOT NULL,action text NOT NULL CHECK(action IN ('edit','merge','split','create')),
 entity_id text,target_id text,payload jsonb NOT NULL,selected_links jsonb NOT NULL DEFAULT '[]',base_versions jsonb NOT NULL DEFAULT '{}',
 reason text NOT NULL,evidence text NOT NULL DEFAULT '',contact_name text NOT NULL DEFAULT '',contact_email text NOT NULL DEFAULT '',
 wants_credit boolean NOT NULL DEFAULT false,status text NOT NULL DEFAULT 'new',decision text NOT NULL DEFAULT '',
 author_id uuid REFERENCES editors(id),reviewer_id uuid REFERENCES editors(id),created_at timestamptz NOT NULL DEFAULT now(),
 follow_hash text NOT NULL
);
CREATE INDEX IF NOT EXISTS changes_status ON changes(status,created_at DESC);
CREATE TABLE IF NOT EXISTS audit (
 id bigserial PRIMARY KEY,change_id uuid REFERENCES changes(id),actor_id uuid REFERENCES editors(id),event text NOT NULL,
 before_state jsonb,after_state jsonb,note text NOT NULL DEFAULT '',created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS rate_limits (key text NOT NULL,bucket bigint NOT NULL,uses integer NOT NULL,PRIMARY KEY(key,bucket));

ALTER TABLE changes ADD COLUMN IF NOT EXISTS dedupe_key text;
ALTER TABLE changes ADD COLUMN IF NOT EXISTS superseded_by uuid REFERENCES changes(id);
ALTER TABLE changes ADD COLUMN IF NOT EXISTS publication_revision bigint;
ALTER TABLE changes ADD COLUMN IF NOT EXISTS published_at timestamptz;
CREATE UNIQUE INDEX IF NOT EXISTS changes_dedupe ON changes(dedupe_key) WHERE dedupe_key IS NOT NULL;
CREATE TABLE IF NOT EXISTS publication_state (
 id integer PRIMARY KEY CHECK(id=1),revision bigint NOT NULL DEFAULT 0,live_revision bigint NOT NULL DEFAULT 0
);
INSERT INTO publication_state(id) VALUES(1) ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS publication_batches (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),revision bigint NOT NULL,state text NOT NULL,
 content text NOT NULL,content_hash text NOT NULL,run_id text NOT NULL,commit_sha text,
 error text NOT NULL DEFAULT '',created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now(),live_at timestamptz
);
-- Eldre «published» betydde berre at registeret var oppdatert, ikkje at sida var ute.
UPDATE publication_state SET revision=revision+1 WHERE id=1 AND EXISTS(SELECT 1 FROM changes WHERE status='published');
UPDATE changes SET status='queued',publication_revision=(SELECT revision FROM publication_state WHERE id=1) WHERE status='published';
-- Forelda framlegg skal ikkje bli ståande i publiseringskøen.
WITH stale AS (
 SELECT c.id,(SELECT a.change_id FROM audit a WHERE a.event='Register oppdatert' AND a.change_id<>c.id AND EXISTS(SELECT 1 FROM jsonb_array_elements(a.before_state->'entities') e WHERE c.base_versions ? (e->>'id')) ORDER BY a.id DESC LIMIT 1) AS replacement
 FROM changes c WHERE c.status='approved' AND EXISTS (
 SELECT 1 FROM jsonb_each_text(c.base_versions) b JOIN entities e ON e.id=b.key
 WHERE NOT e.active OR e.version<>b.value::integer)
), updated AS (UPDATE changes c SET status='superseded',superseded_by=s.replacement FROM stale s WHERE c.id=s.id RETURNING c.id)
INSERT INTO audit(change_id,event,note) SELECT id,'Framlegg erstatta','Oppføringa er allereie endra gjennom ei nyare avgjerd.' FROM updated;

-- Lyd er eit sjølvstendig tillegg. Av-brytaren endrar aldri tekstregisteret.
CREATE TABLE IF NOT EXISTS audio_settings (
 id integer PRIMARY KEY CHECK(id=1), enabled boolean NOT NULL DEFAULT false,
 version integer NOT NULL DEFAULT 1, updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO audio_settings(id) VALUES(1) ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS audio_recordings (
 id text PRIMARY KEY, title text NOT NULL, singer text NOT NULL, place text NOT NULL,
 tsb text NOT NULL CHECK(tsb ~ '^[A-F][0-9]{3}$'), source_tsb text NOT NULL,
 file_url text NOT NULL, source_url text NOT NULL, source_page text NOT NULL,
 sha256 text NOT NULL, bytes bigint NOT NULL,
 active boolean NOT NULL DEFAULT true, reviewed boolean NOT NULL DEFAULT false,
 ballad_url text NOT NULL DEFAULT '', record_url text NOT NULL DEFAULT '',
 note text NOT NULL DEFAULT '', version integer NOT NULL DEFAULT 1,
 updated_at timestamptz NOT NULL DEFAULT now()
);

-- Fleire lydkjelder og TSB-typen D061B (Kjempa Grimborg).
ALTER TABLE audio_recordings ADD COLUMN IF NOT EXISTS source_name text NOT NULL DEFAULT 'Folkemusikkarkivet i Telemark';
ALTER TABLE audio_recordings DROP CONSTRAINT IF EXISTS audio_recordings_tsb_check;
ALTER TABLE audio_recordings ADD CONSTRAINT audio_recordings_tsb_check CHECK(tsb ~ '^[A-F][0-9]{3}[A-Z]?$');

CREATE TABLE IF NOT EXISTS record_feedback (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 record_id text NOT NULL REFERENCES records(id),
 record_title text NOT NULL,
 record_url text NOT NULL,
 record_bin text NOT NULL DEFAULT '',
 record_tsb text NOT NULL,
 issue text NOT NULL CHECK(issue IN ('title','tsb','both','person','source','place','other')),
 reason text NOT NULL,
 evidence text NOT NULL DEFAULT '',
 contact_name text NOT NULL DEFAULT '',
 contact_email text NOT NULL DEFAULT '',
 status text NOT NULL DEFAULT 'new' CHECK(status IN ('new','reviewing','resolved','closed')),
 decision text NOT NULL DEFAULT '',
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE record_feedback DROP CONSTRAINT IF EXISTS record_feedback_issue_check;
ALTER TABLE record_feedback ADD CONSTRAINT record_feedback_issue_check
 CHECK(issue IN ('title','tsb','both','person','source','place','other'));
ALTER TABLE record_feedback DROP CONSTRAINT IF EXISTS record_feedback_status_check;
ALTER TABLE record_feedback ADD CONSTRAINT record_feedback_status_check
 CHECK(status IN ('new','reviewing','resolved','rejected','closed'));
CREATE INDEX IF NOT EXISTS record_feedback_status ON record_feedback(status,created_at DESC);
