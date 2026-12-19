CREATE VIRTUAL TABLE `search_fts` USING fts5(
	`workspace_id` UNINDEXED,
	`kind` UNINDEXED,
	`entity_id` UNINDEXED,
	`title`,
	`body`,
	`subtitle` UNINDEXED,
	tokenize = 'unicode61'
);
--> statement-breakpoint
INSERT INTO `search_fts` (`workspace_id`, `kind`, `entity_id`, `title`, `body`, `subtitle`)
SELECT `workspace_id`, 'pull_request', CAST(`number` AS TEXT), `title`, `body`, 'PR #' || `number` || ' · @' || `author_login`
FROM `github_pull_requests`;
--> statement-breakpoint
INSERT INTO `search_fts` (`workspace_id`, `kind`, `entity_id`, `title`, `body`, `subtitle`)
SELECT `workspace_id`, 'issue', CAST(`number` AS TEXT), `title`, `body`, 'Issue #' || `number` || ' · @' || `author_login`
FROM `github_issues`;
