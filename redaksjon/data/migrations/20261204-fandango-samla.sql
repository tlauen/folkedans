-- Keep retired parts and their feedback addressable while publishing one tune.
ALTER TABLE redaksjon.melody_tracks ADD COLUMN IF NOT EXISTS superseded_by text
 REFERENCES redaksjon.melody_tracks(id);
