-- Default off. Reports are explicitly opted-in browser observations, not verified execution/grades.
CREATE TABLE ide_telemetry_config (
 singleton BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK(singleton),
 enabled BOOLEAN NOT NULL DEFAULT FALSE,
 revision INTEGER NOT NULL DEFAULT 0 CHECK(revision>=0),
 updated_by TEXT REFERENCES users(id) ON DELETE RESTRICT
);
INSERT INTO ide_telemetry_config(singleton) VALUES(TRUE);
CREATE TABLE ide_telemetry_policy_audit (
 revision INTEGER PRIMARY KEY,
 enabled BOOLEAN NOT NULL,
 actor TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 reason TEXT NOT NULL CHECK(length(btrim(reason)) BETWEEN 3 AND 240),
 changed_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE ide_telemetry_hourly (
 uid TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 hour BIGINT NOT NULL CHECK(hour>=0),
 runs INTEGER NOT NULL CHECK(runs>=0),
 tests INTEGER NOT NULL CHECK(tests>=0),
 failures INTEGER NOT NULL CHECK(failures>=0 AND failures<=runs+tests),
 duration_ms BIGINT NOT NULL CHECK(duration_ms>=0 AND duration_ms<=(runs+tests)*60000),
 CHECK(runs+tests BETWEEN 1 AND 120),
 PRIMARY KEY(uid,hour)
);
CREATE INDEX ide_telemetry_hour ON ide_telemetry_hourly(hour);
