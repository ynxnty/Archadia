CREATE TABLE `graph_layout_cache` (
	`input_hash` text PRIMARY KEY NOT NULL,
	`mode` text NOT NULL,
	`result` text NOT NULL,
	`created_at` text NOT NULL
);
