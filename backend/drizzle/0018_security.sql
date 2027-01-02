-- Session handles, email lookups and limiter keys are opaque, never bearer credentials.
CREATE TABLE IF NOT EXISTS v1_sessions (
 handle TEXT PRIMARY KEY, account TEXT NOT NULL, expires INTEGER NOT NULL
) STRICT;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS v1_sessions_account ON v1_sessions(account);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS v1_sessions_expiry ON v1_sessions(expires);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS v1_budgets (
 scope TEXT PRIMARY KEY, times TEXT NOT NULL, expires INTEGER NOT NULL
) STRICT;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS v1_budgets_expiry ON v1_budgets(expires);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS payment_cleanup ON payment_attempts(newest);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS v1_proof_retention (
 application TEXT PRIMARY KEY REFERENCES applications(id) ON DELETE CASCADE, expires INTEGER NOT NULL
) STRICT;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS v1_proof_expiry ON v1_proof_retention(expires);
--> statement-breakpoint
INSERT OR IGNORE INTO v1_proof_retention(application,expires)
 SELECT id,updated+2592000000 FROM applications WHERE stage='confirmed' AND demo=1 AND updated IS NOT NULL;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS v1_proof_start AFTER UPDATE OF stage ON applications
 WHEN NEW.stage='confirmed' AND NEW.demo=1 AND OLD.stage<>'confirmed'
 BEGIN
  INSERT OR IGNORE INTO v1_proof_retention(application,expires) VALUES(NEW.id,NEW.updated+2592000000);
 END;
