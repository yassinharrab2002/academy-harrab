-- Owner-only local media; no public links are created by storing a file.
CREATE TABLE owner_media (
 id TEXT PRIMARY KEY CHECK(id ~ '^media-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$'),
 filename TEXT NOT NULL CHECK(length(filename) BETWEEN 1 AND 100),
 mime TEXT NOT NULL CHECK(mime IN ('image/png','image/jpeg','image/webp','video/mp4','video/webm','application/pdf','text/plain')),
 sha256 TEXT NOT NULL CHECK(sha256 ~ '^[0-9a-f]{64}$'),
 bytes INTEGER NOT NULL CHECK(bytes BETWEEN 1 AND 8388608),
 data BYTEA NOT NULL CHECK(octet_length(data)=bytes),
 created_at BIGINT NOT NULL CHECK(created_at>0),
 actor TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT
);
CREATE INDEX owner_media_created ON owner_media(created_at DESC,id);
