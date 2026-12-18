// Applies database migrations (drizzle/) before a build. Does nothing without DATABASE_URL, so local
// builds and the claude.ai preview work without a database.
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

// Migrations need a direct connection (not the pooled one), when the host offers both.
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.log("migrate: no DATABASE_URL, skipping");
  process.exit(0);
}
const pool = new pg.Pool({ connectionString: url.replace(/([?&]sslmode=)(prefer|require|verify-ca)\b/, "$1verify-full"), max: 1 });
try {
  await migrate(drizzle(pool), { migrationsFolder: "drizzle" });
  console.log("migrate: database is up to date");
} finally {
  await pool.end();
}
