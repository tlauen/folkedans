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
