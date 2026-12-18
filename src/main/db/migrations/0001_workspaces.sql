CREATE TABLE `workspace_settings` (
	`workspace_id` text PRIMARY KEY NOT NULL,
	`adr_directory` text,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `workspaces` (
	`id` text PRIMARY KEY NOT NULL,
	`local_path` text NOT NULL,
	`name` text NOT NULL,
	`owner` text,
	`issue_integration_enabled` integer NOT NULL,
	`created_at` text NOT NULL,
	`last_opened_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `workspaces_local_path_unique` ON `workspaces` (`local_path`);