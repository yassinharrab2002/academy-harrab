CREATE TABLE drafts (
	uid text NOT NULL,
	item text NOT NULL,
	versions text NOT NULL,
	updated integer NOT NULL,
	PRIMARY KEY(uid, item)
);

CREATE TABLE threads (
	id text PRIMARY KEY NOT NULL,
	uid text NOT NULL,
	subject text NOT NULL,
	lesson text NOT NULL,
	status text NOT NULL,
	messages text NOT NULL,
	revision integer NOT NULL,
	updated integer NOT NULL
);
