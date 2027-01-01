CREATE TABLE `pass_inbox` (
	`pass` text PRIMARY KEY NOT NULL,
	`registration` text NOT NULL,
	`recipient` text NOT NULL,
	`delivery` text DEFAULT 'pending' NOT NULL,
	FOREIGN KEY (`registration`) REFERENCES `applications`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `recipient_idx` ON `pass_inbox` (`recipient`);--> statement-breakpoint
CREATE INDEX `registration_idx` ON `pass_inbox` (`registration`);