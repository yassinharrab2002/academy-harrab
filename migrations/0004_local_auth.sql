CREATE TABLE identities(
 uid TEXT PRIMARY KEY REFERENCES users(id),
 email TEXT UNIQUE NOT NULL,
 secret TEXT NOT NULL
);
CREATE TABLE sessions(
 digest TEXT PRIMARY KEY,
 uid TEXT NOT NULL REFERENCES identities(uid),
 expires INTEGER NOT NULL
);
CREATE INDEX session_lifetime ON sessions(expires);
CREATE INDEX session_owner ON sessions(uid);
CREATE INDEX thread_owner ON threads(uid,updated);
CREATE INDEX by_day ON usage(day);
CREATE INDEX gradebook ON attempts(unit,stamp);
CREATE INDEX journal_target ON journal(target,seq);
