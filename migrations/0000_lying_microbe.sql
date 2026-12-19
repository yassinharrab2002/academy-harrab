CREATE TABLE records (
	kind text NOT NULL,
	id text NOT NULL,
	data text NOT NULL,
	PRIMARY KEY(kind, id)
);

CREATE TABLE usage (
	uid text NOT NULL,
	day text NOT NULL,
	spent integer NOT NULL,
	until integer NOT NULL,
	PRIMARY KEY(uid, day)
);

CREATE TABLE users (
	id text PRIMARY KEY NOT NULL,
	email text NOT NULL,
	blocked integer DEFAULT 0,
	plan text DEFAULT '',
	expires integer DEFAULT 0,
	bonus integer DEFAULT 0,
	request text DEFAULT '',
	joined integer NOT NULL
);
