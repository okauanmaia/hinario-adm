ALTER TABLE `users` ADD `status` text DEFAULT 'ativo' NOT NULL;--> statement-breakpoint
CREATE TABLE `videos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`hymn_id` integer,
	`extra_hymn_id` integer,
	`youtube_url` text NOT NULL,
	`title` text NOT NULL,
	`notes` text,
	`added_by_user_id` integer NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`reviewed_by_user_id` integer,
	`reviewed_at` integer,
	`review_notes` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`hymn_id`) REFERENCES `hymns`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`extra_hymn_id`) REFERENCES `extra_hymns`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`added_by_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`reviewed_by_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `videos_hymn_status_idx` ON `videos` (`hymn_id`,`status`);--> statement-breakpoint
CREATE INDEX `videos_status_idx` ON `videos` (`status`);
