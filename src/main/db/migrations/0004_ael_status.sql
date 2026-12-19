CREATE TABLE `ael_status_states` (
	`workspace_id` text PRIMARY KEY NOT NULL,
	`status` text NOT NULL,
	`violation_count` integer NOT NULL,
	`ael_version` text,
	`supported_version` text NOT NULL,
	`error_code` text,
	`error_message` text,
	`checked_at` text NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE cascade
);
