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

-- Melodifiler er versjonerte. Publikum kan aldri endre aktiv versjon eller tempo.
CREATE TABLE IF NOT EXISTS melody_tracks (
 id text PRIMARY KEY,title text NOT NULL,variant text NOT NULL DEFAULT '',group_id text NOT NULL,
 beat_unit double precision NOT NULL CHECK(beat_unit>0),tempo integer NOT NULL CHECK(tempo BETWEEN 40 AND 240),
 active_revision text NOT NULL,version integer NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS melody_versions (
 id text PRIMARY KEY,track_id text NOT NULL REFERENCES melody_tracks(id),xml text NOT NULL,
 content_hash text NOT NULL CHECK(content_hash ~ '^[a-f0-9]{64}$'),data jsonb NOT NULL,
 status text NOT NULL CHECK(status IN ('draft','approved')),reason text NOT NULL DEFAULT '',
 base_version integer NOT NULL,created_by uuid REFERENCES editors(id),approved_by uuid REFERENCES editors(id),
 created_at timestamptz NOT NULL DEFAULT now(),approved_at timestamptz,
 UNIQUE(track_id,id)
);
DO $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conname='melody_active_version' AND conrelid='redaksjon.melody_tracks'::regclass) THEN
  ALTER TABLE melody_tracks ADD CONSTRAINT melody_active_version
   FOREIGN KEY(id,active_revision) REFERENCES melody_versions(track_id,id) DEFERRABLE INITIALLY DEFERRED;
 END IF;
END $$;
CREATE TABLE IF NOT EXISTS melody_feedback (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),track_id text NOT NULL,revision text NOT NULL,
 content_hash text NOT NULL,rating text CHECK(rating IN ('right','wrong')),
 tempo integer CHECK(tempo BETWEEN 40 AND 240),beat double precision NOT NULL CHECK(beat>=0),
 comment text NOT NULL DEFAULT '' CHECK(length(comment)<=2000),submission_id uuid NOT NULL UNIQUE,
 status text NOT NULL DEFAULT 'new' CHECK(status IN ('new','resolved','rejected')),decision text NOT NULL DEFAULT '',
 created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(track_id,revision) REFERENCES melody_versions(track_id,id),
 CHECK(rating IS NOT NULL OR tempo IS NOT NULL),CHECK(rating IS DISTINCT FROM 'wrong' OR length(comment)>=3)
);
CREATE INDEX IF NOT EXISTS melody_feedback_version ON melody_feedback(track_id,revision,created_at DESC);

-- Skanderingsmeldingar deler mottak og oppfølging med melodimeldingar, men ikkje røystetal.
ALTER TABLE melody_feedback ADD COLUMN IF NOT EXISTS scansion jsonb;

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

-- Keep retired parts and their feedback addressable while publishing one tune.
ALTER TABLE redaksjon.melody_tracks ADD COLUMN IF NOT EXISTS superseded_by text
 REFERENCES redaksjon.melody_tracks(id);
-- Source content stays in Git. Only editorial overlays and private feedback live here.
CREATE TABLE IF NOT EXISTS content_edits (
 id text PRIMARY KEY, page_path text NOT NULL, site text NOT NULL CHECK(site IN ('folkedans','balladearkivet')),
 source_hash text NOT NULL, draft_html text NOT NULL, published_html text,
 version integer NOT NULL DEFAULT 1, updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE content_edits ADD COLUMN IF NOT EXISTS published_version integer;
CREATE INDEX IF NOT EXISTS content_edits_page ON content_edits(page_path);
CREATE TABLE IF NOT EXISTS content_history (
 id bigserial PRIMARY KEY, content_id text NOT NULL REFERENCES content_edits(id),
 actor_id uuid NOT NULL REFERENCES editors(id), event text NOT NULL,
 before_state jsonb, after_state jsonb NOT NULL, reason text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS site_feedback (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), submission_id uuid UNIQUE NOT NULL,
 site text NOT NULL CHECK(site IN ('folkedans','balladearkivet')), page_path text NOT NULL,
 target_id text NOT NULL DEFAULT '', target_label text NOT NULL DEFAULT '', source_hash text NOT NULL DEFAULT '',
 context jsonb NOT NULL DEFAULT '{}', comment text NOT NULL,
 contact_name text NOT NULL DEFAULT '', contact_email text NOT NULL DEFAULT '', wants_credit boolean NOT NULL DEFAULT false,
 status text NOT NULL DEFAULT 'new' CHECK(status IN ('new','reviewing','resolved','rejected')),
 decision text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS site_feedback_page ON site_feedback(page_path,created_at DESC);
CREATE TABLE IF NOT EXISTS redaksjon.source_links (
 id text PRIMARY KEY, record_id text NOT NULL REFERENCES redaksjon.records(id),
 provider text NOT NULL CHECK(provider IN ('SAMLA','Digitalarkivet')),
 url text NOT NULL, scope text NOT NULL CHECK(scope IN ('page','manuscript')),
 status text NOT NULL DEFAULT 'suggested' CHECK(status IN ('suggested','approved','rejected')),
 evidence text NOT NULL DEFAULT '', note text NOT NULL DEFAULT '',
 version integer NOT NULL DEFAULT 1, updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS source_links_record ON redaksjon.source_links(record_id);
CREATE INDEX IF NOT EXISTS source_links_status ON redaksjon.source_links(status);

CREATE UNIQUE INDEX IF NOT EXISTS source_links_record_url ON redaksjon.source_links(record_id,url);
ALTER TABLE redaksjon.source_links ADD COLUMN IF NOT EXISTS target_revision integer NOT NULL DEFAULT 1;
CREATE TABLE IF NOT EXISTS redaksjon.source_link_votes (
 link_id text NOT NULL REFERENCES redaksjon.source_links(id),
 target_revision integer NOT NULL, voter_hash text NOT NULL,
 rating text NOT NULL CHECK(rating IN ('yes','no')), updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(link_id,target_revision,voter_hash)
);

-- Turdansboka har valsar og treturar over 160 slag/minutt.
ALTER TABLE melody_tracks DROP CONSTRAINT IF EXISTS melody_tracks_tempo_check;
ALTER TABLE melody_tracks ADD CONSTRAINT melody_tracks_tempo_check CHECK(tempo BETWEEN 40 AND 240);
ALTER TABLE melody_feedback DROP CONSTRAINT IF EXISTS melody_feedback_tempo_check;
ALTER TABLE melody_feedback ADD CONSTRAINT melody_feedback_tempo_check CHECK(tempo BETWEEN 40 AND 240);
