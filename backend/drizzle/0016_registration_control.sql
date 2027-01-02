CREATE TABLE v1_registration_control (
 id INTEGER PRIMARY KEY CHECK(id=1),
 is_open INTEGER NOT NULL DEFAULT 0 CHECK(is_open IN (0,1)),
 revision INTEGER NOT NULL DEFAULT 0 CHECK(revision>=0)
) STRICT;
--> statement-breakpoint
INSERT INTO v1_registration_control(id) VALUES(1);
