-- Idempotent: preview databases may already hold these tables from an earlier build of this branch.
CREATE TABLE IF NOT EXISTS "league_group" (
	"id" text PRIMARY KEY NOT NULL,
	"period" text NOT NULL,
	"tier" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "league_member" (
	"period" text NOT NULL,
	"user_id" text NOT NULL,
	"group_id" text NOT NULL,
	"tier" integer NOT NULL,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	"final_rank" integer,
	"moved" text
);
--> statement-breakpoint
DO $$ BEGIN ALTER TABLE "league_member" ADD CONSTRAINT "league_member_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
DO $$ BEGIN ALTER TABLE "league_member" ADD CONSTRAINT "league_member_group_id_league_group_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."league_group"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "league_group_period_tier" ON "league_group" USING btree ("period","tier");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "league_member_period_user" ON "league_member" USING btree ("period","user_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "league_member_group" ON "league_member" USING btree ("group_id");