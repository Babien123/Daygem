CREATE TABLE "daily_pick" (
	"date_key" text PRIMARY KEY NOT NULL,
	"games" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
