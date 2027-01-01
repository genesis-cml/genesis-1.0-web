CREATE TABLE IF NOT EXISTS v1_staff_next (
 email TEXT PRIMARY KEY COLLATE NOCASE,
 role TEXT NOT NULL CHECK(role IN ('registration','transactions','partners','technical')),
 changed INTEGER NOT NULL
);
--> statement-breakpoint
INSERT OR REPLACE INTO v1_staff_next(email,role,changed) SELECT email,role,changed FROM v1_staff;
--> statement-breakpoint
DROP TABLE v1_staff;
--> statement-breakpoint
ALTER TABLE v1_staff_next RENAME TO v1_staff;
