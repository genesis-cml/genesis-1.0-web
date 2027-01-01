CREATE TABLE IF NOT EXISTS `team_invites` (
	`code` text PRIMARY KEY NOT NULL,
	`team_id` text NOT NULL,
	`lead_user_id` text NOT NULL,
	`lead_email` text NOT NULL,
	`team_name` text NOT NULL,
	`domain` text NOT NULL,
	`college` text NOT NULL,
	`invited_emails` text DEFAULT '[]' NOT NULL,
	`members_json` text DEFAULT '[]' NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`created` integer NOT NULL,
	`updated` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `invite_lead_idx` ON `team_invites` (`lead_user_id`);
