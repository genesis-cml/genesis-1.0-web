CREATE TABLE `members` (
	`pass` text PRIMARY KEY NOT NULL,
	`team` text NOT NULL,
	`name` text NOT NULL,
	FOREIGN KEY (`team`) REFERENCES `teams`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `people` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`role` text NOT NULL,
	`photo` text,
	`active` integer NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `staff` (
	`email` text PRIMARY KEY NOT NULL
);
--> statement-breakpoint
CREATE TABLE `stamps` (
	`pass` text NOT NULL,
	`kind` text NOT NULL,
	`time` integer NOT NULL,
	`clerk` text NOT NULL,
	PRIMARY KEY(`pass`, `kind`),
	FOREIGN KEY (`pass`) REFERENCES `members`(`pass`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `teams` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`domain` text NOT NULL,
	`college` text NOT NULL,
	`access` text NOT NULL,
	`created` integer NOT NULL,
	`brief` text,
	`released` integer,
	`uploads` integer DEFAULT 0 NOT NULL,
	`stage` text,
	`deadline` integer,
	`file` text,
	`filename` text,
	`uploaded` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `teams_slug_unique` ON `teams` (`slug`);--> statement-breakpoint
CREATE UNIQUE INDEX `teams_access_unique` ON `teams` (`access`);