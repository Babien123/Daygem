-- Idempotent: preview databases may already hold this table from an earlier build of this branch.
CREATE TABLE IF NOT EXISTS "push_reminder" (
	"endpoint" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"p256dh" text NOT NULL,
	"auth" text NOT NULL,
	"time_zone" text NOT NULL,
	"hour" integer NOT NULL,
	"next_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN ALTER TABLE "push_reminder" ADD CONSTRAINT "push_reminder_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "push_reminder_next" ON "push_reminder" USING btree ("next_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "push_reminder_user" ON "push_reminder" USING btree ("user_id");