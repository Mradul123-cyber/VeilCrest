CREATE TABLE `matches` (
	`code` text PRIMARY KEY NOT NULL,
	`blue` text NOT NULL,
	`red` text,
	`state` text NOT NULL,
	`version` integer NOT NULL,
	`expires` integer NOT NULL
);
