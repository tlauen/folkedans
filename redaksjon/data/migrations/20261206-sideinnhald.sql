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
