CREATE TABLE attempts (
	uid text NOT NULL,
	unit integer NOT NULL,
	attempt integer NOT NULL,
	token text NOT NULL,
	stamp integer NOT NULL,
	score integer NOT NULL,
	threshold integer NOT NULL,
	detail text NOT NULL,
	PRIMARY KEY(uid, unit, attempt)
);
