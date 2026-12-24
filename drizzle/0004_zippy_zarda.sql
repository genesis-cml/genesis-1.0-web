CREATE TABLE `payment_settings` (
	`id` text PRIMARY KEY NOT NULL,
	`payload` text NOT NULL,
	`updated` integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE `applications` ADD `stage` text DEFAULT 'legacy' NOT NULL;--> statement-breakpoint
ALTER TABLE `applications` ADD `demo` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `applications` ADD `nameKey` text;--> statement-breakpoint
ALTER TABLE `applications` ADD `utrKey` text;--> statement-breakpoint
ALTER TABLE `applications` ADD `teamId` text;--> statement-breakpoint
ALTER TABLE `applications` ADD `updated` integer;--> statement-breakpoint
CREATE UNIQUE INDEX `request_name_idx` ON `applications` (`nameKey`);--> statement-breakpoint
CREATE UNIQUE INDEX `request_utr_idx` ON `applications` (`utrKey`);--> statement-breakpoint
CREATE UNIQUE INDEX `request_team_idx` ON `applications` (`teamId`);--> statement-breakpoint
CREATE INDEX `request_queue_idx` ON `applications` (`stage`,`demo`,`created`);--> statement-breakpoint
CREATE INDEX `member_team_idx` ON `members` (`team`);--> statement-breakpoint
CREATE INDEX `stamp_kind_idx` ON `stamps` (`kind`);