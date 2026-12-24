ALTER TABLE `people` ADD `category` text DEFAULT 'Core team' NOT NULL;--> statement-breakpoint
ALTER TABLE `staff` ADD `permission` text DEFAULT 'scanner' NOT NULL;