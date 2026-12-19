// Which database this build or server talks to. Shared by the app, the migration step and next.config.
//
// Production uses DATABASE_URL. Preview and development deployments use PREVIEW_DATABASE_URL when it
// is set (a separate Neon database, "daygem-preview-db"), so trying a branch never touches real
// players' data. `unpooled` gives the direct connection that migrations need.
export function databaseUrl(env = process.env, { unpooled = false } = {}) {
  const preview = env.VERCEL_ENV && env.VERCEL_ENV !== "production";
  if (preview && env.PREVIEW_DATABASE_URL) return (unpooled && env.PREVIEW_DATABASE_URL_UNPOOLED) || env.PREVIEW_DATABASE_URL;
  return (unpooled && env.DATABASE_URL_UNPOOLED) || env.DATABASE_URL || undefined;
}
