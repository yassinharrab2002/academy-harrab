-- Additive, default-private professional profiles. No changes to learning,
-- credentials, owner administration, existing memberships or grading.
CREATE TABLE developer_profiles (
 uid TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 revision INTEGER NOT NULL DEFAULT 1 CHECK (revision > 0),
 slug TEXT UNIQUE CHECK (slug IS NULL OR slug ~ '^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$'),
 display_name TEXT NOT NULL DEFAULT '' CHECK (char_length(display_name) <= 80),
 headline TEXT NOT NULL DEFAULT '' CHECK (char_length(headline) <= 140),
 bio TEXT NOT NULL DEFAULT '' CHECK (char_length(bio) <= 1200),
 skills JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(skills)='array' AND jsonb_array_length(skills)<=12),
 projects JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(projects)='array' AND jsonb_array_length(projects)<=12),
 github_username TEXT NOT NULL DEFAULT '' CHECK (char_length(github_username)<=39),
 show_github BOOLEAN NOT NULL DEFAULT FALSE,
 show_certificate BOOLEAN NOT NULL DEFAULT FALSE,
 is_public BOOLEAN NOT NULL DEFAULT FALSE,
 updated_at BIGINT NOT NULL CHECK(updated_at>=0),
 CHECK (NOT is_public OR (slug IS NOT NULL AND char_length(btrim(display_name)) > 0)),
 CHECK (NOT show_github OR github_username <> '')
);
