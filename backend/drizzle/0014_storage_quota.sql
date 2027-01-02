CREATE TABLE r2_quota (
 id INTEGER PRIMARY KEY CHECK(id=1),
 month TEXT NOT NULL CHECK(month GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]'),
 writes INTEGER NOT NULL DEFAULT 0 CHECK(writes>=0),
 reads INTEGER NOT NULL DEFAULT 0 CHECK(reads>=0),
 recovery_reads INTEGER NOT NULL DEFAULT 0 CHECK(recovery_reads BETWEEN 0 AND reads),
 claim TEXT
) STRICT;
--> statement-breakpoint
INSERT INTO r2_quota(id,month) VALUES(1,strftime('%Y-%m','now'));
--> statement-breakpoint
CREATE TABLE r2_objects (
 object_key TEXT PRIMARY KEY,
 application TEXT,
 bytes INTEGER NOT NULL CHECK(bytes>=0),
 state TEXT NOT NULL CHECK(state IN ('writing','staged','stored','deleting','uncertain','inspect','cleanup')),
 token TEXT NOT NULL,
 changed INTEGER NOT NULL
) STRICT;
--> statement-breakpoint
CREATE UNIQUE INDEX r2_one_proof ON r2_objects(application) WHERE state IN ('writing','staged','stored');
--> statement-breakpoint
CREATE INDEX r2_work ON r2_objects(state,changed);
