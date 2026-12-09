CREATE TABLE `survey_responses` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`selected` text NOT NULL,
	`unneeded` text NOT NULL,
	`ages` text NOT NULL,
	`priority` text NOT NULL,
	`missing` text NOT NULL,
	`reason` text NOT NULL,
	`none` text NOT NULL,
	`version` text NOT NULL,
	`ratings` text NOT NULL DEFAULT '{}',
	`module_comments` text NOT NULL DEFAULT '{}'
);
