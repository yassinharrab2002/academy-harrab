CREATE TABLE activity (
	uid text NOT NULL,
	kind text NOT NULL,
	item text NOT NULL,
	value text NOT NULL,
	stamp integer NOT NULL,
	PRIMARY KEY(uid, kind, item)
);

CREATE TABLE journal (
	seq integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY NOT NULL,
	stamp integer NOT NULL,
	actor text NOT NULL,
	action text NOT NULL,
	target text NOT NULL,
	details text NOT NULL
);
