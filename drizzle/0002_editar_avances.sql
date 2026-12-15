ALTER TABLE `avances` ADD `editado_at` integer;--> statement-breakpoint
ALTER TABLE `avances` ADD `editado_por` text REFERENCES user(id);