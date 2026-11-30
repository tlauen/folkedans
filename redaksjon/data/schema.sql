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
