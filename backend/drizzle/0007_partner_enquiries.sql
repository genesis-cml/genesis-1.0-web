CREATE TABLE IF NOT EXISTS `partner_enquiries` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`org` text NOT NULL,
	`email` text NOT NULL,
	`phone` text DEFAULT '' NOT NULL,
	`interest` text NOT NULL,
	`offer` text DEFAULT '' NOT NULL,
	`message` text NOT NULL,
	`emailed` integer DEFAULT 0 NOT NULL,
	`created` integer NOT NULL
);
