CREATE TABLE `ael_spec_bindings` (
	`workspace_id` text NOT NULL,
	`component_id` text NOT NULL,
	`owns` text NOT NULL,
	`packages` text NOT NULL,
	`own_purposes` text NOT NULL,
	PRIMARY KEY(`workspace_id`, `component_id`),
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `ael_spec_components` (
	`workspace_id` text NOT NULL,
	`id` text NOT NULL,
	`title` text NOT NULL,
	`statement` text NOT NULL,
	`description` text,
	`parent` text,
	`external` integer NOT NULL,
	`runtime` text,
	`visibility` text,
	`forbids` text NOT NULL,
	PRIMARY KEY(`workspace_id`, `id`),
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `ael_spec_flows` (
	`workspace_id` text NOT NULL,
	`id` text NOT NULL,
	`title` text NOT NULL,
	`statement` text NOT NULL,
	`description` text,
	`mode` text NOT NULL,
	`trigger` text,
	`steps` text NOT NULL,
	`preserves` text NOT NULL,
	PRIMARY KEY(`workspace_id`, `id`),
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `ael_spec_invariants` (
	`workspace_id` text NOT NULL,
	`id` text NOT NULL,
	`title` text NOT NULL,
	`statement` text NOT NULL,
	`category` text,
	`scope` text NOT NULL,
	PRIMARY KEY(`workspace_id`, `id`),
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `ael_spec_states` (
	`workspace_id` text PRIMARY KEY NOT NULL,
	`status` text NOT NULL,
	`ael_version` text,
	`supported_version` text NOT NULL,
	`error_code` text,
	`error_message` text,
	`loaded_at` text NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `ael_spec_uses` (
	`workspace_id` text NOT NULL,
	`source_component_id` text NOT NULL,
	`ordinal` integer NOT NULL,
	`target_component_id` text NOT NULL,
	`purpose` text,
	`via` text NOT NULL,
	PRIMARY KEY(`workspace_id`, `source_component_id`, `ordinal`),
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE cascade
);
