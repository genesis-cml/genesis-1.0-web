CREATE TABLE `applications` (
	`id` text PRIMARY KEY NOT NULL,
	`applicant` text NOT NULL,
	`payload` text NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `applications_applicant_unique` ON `applications` (`applicant`);