CREATE TABLE IF NOT EXISTS v1_staff (
 email TEXT PRIMARY KEY COLLATE NOCASE,
 role TEXT NOT NULL CHECK(role IN ('registration','partners','technical')),
 changed INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS v1_audit (
 id TEXT PRIMARY KEY, actor TEXT NOT NULL, action TEXT NOT NULL, subject TEXT NOT NULL, created INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS v1_mail (
 application TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
 member INTEGER NOT NULL, state TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0,
 due INTEGER NOT NULL, provider_id TEXT, last_error TEXT, PRIMARY KEY(application,member)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS v1_mail_due ON v1_mail(state,due);
