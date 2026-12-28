-- Multi-file project workspaces are separate from the free lab and legacy drafts.
CREATE TABLE ide_project_workspaces (
 uid TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 project_id TEXT NOT NULL CHECK(project_id ~ '^(0|[1-9][0-9]{0,2})$'),
 revision INTEGER NOT NULL CHECK(revision>0),
 files JSONB NOT NULL CHECK(jsonb_typeof(files)='array' AND jsonb_array_length(files) BETWEEN 1 AND 16 AND octet_length(files::text)<=196608),
 updated_at BIGINT NOT NULL CHECK(updated_at>=0),
 PRIMARY KEY(uid,project_id)
);
CREATE TABLE ide_project_versions (
 uid TEXT NOT NULL,
 project_id TEXT NOT NULL,
 revision INTEGER NOT NULL CHECK(revision>0),
 files JSONB NOT NULL CHECK(jsonb_typeof(files)='array' AND jsonb_array_length(files) BETWEEN 1 AND 16 AND octet_length(files::text)<=196608),
 created_at BIGINT NOT NULL CHECK(created_at>=0),
 PRIMARY KEY(uid,project_id,revision),
 FOREIGN KEY(uid,project_id) REFERENCES ide_project_workspaces(uid,project_id) ON DELETE CASCADE
);
