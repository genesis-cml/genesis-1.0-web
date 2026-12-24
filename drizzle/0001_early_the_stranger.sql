CREATE TABLE `bulletins` (
	`id` text PRIMARY KEY NOT NULL,
	`message` text NOT NULL,
	`active` integer NOT NULL,
	`updated` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `programme` (
	`id` integer PRIMARY KEY NOT NULL,
	`startDate` text NOT NULL,
	`endDate` text NOT NULL,
	`startTime` text,
	`crewLive` integer DEFAULT 0 NOT NULL
);
