CREATE TABLE `github_issues` (
	`workspace_id` text NOT NULL,
	`number` integer NOT NULL,
	`title` text NOT NULL,
	`state` text NOT NULL,
	`body` text NOT NULL,
	`labels` text NOT NULL,
	`author_login` text NOT NULL,
	`html_url` text NOT NULL,
	`closed_at` text,
	`updated_at` text,
	PRIMARY KEY(`workspace_id`, `number`),
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `github_pull_requests` (
	`workspace_id` text NOT NULL,
	`number` integer NOT NULL,
	`title` text NOT NULL,
	`state` text NOT NULL,
	`body` text NOT NULL,
	`author_login` text NOT NULL,
	`head_ref` text NOT NULL,
	`base_ref` text NOT NULL,
	`additions` integer NOT NULL,
	`deletions` integer NOT NULL,
	`changed_files` integer NOT NULL,
	`html_url` text NOT NULL,
	`closed_at` text,
	`merged_at` text,
	`updated_at` text,
	PRIMARY KEY(`workspace_id`, `number`),
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `github_sync_resources` (
	`workspace_id` text NOT NULL,
	`resource` text NOT NULL,
	`etag` text,
	`synced_at` text,
	PRIMARY KEY(`workspace_id`, `resource`),
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `github_sync_states` (
	`workspace_id` text PRIMARY KEY NOT NULL,
	`last_status` text NOT NULL,
	`last_attempt_at` text NOT NULL,
	`last_synced_at` text,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE cascade
);
