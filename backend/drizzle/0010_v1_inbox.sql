CREATE INDEX IF NOT EXISTS partner_inbox_idx ON partner_enquiries(created DESC, id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS registration_inbox_idx ON applications(demo, updated DESC, id);
