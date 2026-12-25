CREATE TABLE "visit_event" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"visitor" text NOT NULL,
	"device" text NOT NULL,
	"kind" text NOT NULL,
	"page" text NOT NULL,
	"game_id" text,
	"source" text
);
--> statement-breakpoint
CREATE TABLE "visit_salt" (
	"day" text PRIMARY KEY NOT NULL,
	"salt" text NOT NULL
);
--> statement-breakpoint
CREATE INDEX "visit_event_at" ON "visit_event" USING btree ("at");--> statement-breakpoint
CREATE INDEX "visit_event_visitor" ON "visit_event" USING btree ("visitor","at");