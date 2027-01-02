-- Numbers belong to the event, including after removal of a registration.
CREATE TABLE IF NOT EXISTS v1_domain_counters (
  prefix TEXT PRIMARY KEY CHECK(prefix IN ('SD','CS','AIML')),
  last_number INTEGER NOT NULL DEFAULT 0 CHECK(last_number >= 0)
) STRICT;
--> statement-breakpoint
INSERT OR IGNORE INTO v1_domain_counters(prefix) VALUES ('SD'),('CS'),('AIML');
