ALTER TABLE "attempt" ADD COLUMN IF NOT EXISTS "variant" text DEFAULT '' NOT NULL;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "attempt_best_idx" ON "attempt" USING btree ("game_id","variant","status","puzzle");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "attempt_user_idx" ON "attempt" USING btree ("user_id","started_at");