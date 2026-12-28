-- New multi-file IDE workspace, separate from existing single-file drafts.
-- All writes are actor-scoped and study-lease-gated by the Academy service.
CREATE TABLE ide_workspaces (
 uid TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 revision INTEGER NOT NULL CHECK(revision>0),
 files JSONB NOT NULL CHECK(jsonb_typeof(files)='array' AND jsonb_array_length(files) BETWEEN 1 AND 16 AND octet_length(files::text)<=196608),
 updated_at BIGINT NOT NULL CHECK(updated_at>=0)
);
CREATE TABLE ide_workspace_versions (
 uid TEXT NOT NULL REFERENCES ide_workspaces(uid) ON DELETE CASCADE,
 revision INTEGER NOT NULL CHECK(revision>0),
 files JSONB NOT NULL CHECK(jsonb_typeof(files)='array' AND jsonb_array_length(files) BETWEEN 1 AND 16 AND octet_length(files::text)<=196608),
 created_at BIGINT NOT NULL CHECK(created_at>=0),
 PRIMARY KEY(uid,revision)
);
