/**
 * The preview runs inside a claude.ai artifact, which only allows "#name" hashes.
 * These map the app's real paths to hash names and back.
 */
export function pathToHash(href: string): string {
  const [pathAndQuery] = href.split("#");
  const [path = "/", query = ""] = (pathAndQuery ?? "/").split("?");
  const params = new URLSearchParams(query);
  const parts = path.split("/").filter(Boolean);
  if (parts.length === 0) return "#home";
  if (parts[0] === "categories" && parts[1]) return `#categories-${parts[1]}`;
  if (parts[0] === "play") {
    const mode = params.get("mode");
    if (mode === "ghost") return `#play-${parts[1]}-ghost${params.get("puzzle") ?? ""}`;
    return `#play-${parts[1]}-${mode === "daily" ? "daily" : "practice"}`;
  }
  const extra = params.get("category") ?? params.get("board") ?? params.get("tab") ?? params.get("week");
  return `#${parts[0]}${extra ? `-${extra}` : ""}`;
}

export function hashToPath(hash: string): string {
  const name = hash.replace(/^#/, "");
  if (!name || name === "home") return "/";
  const g = name.match(/^play-(.+)-ghost(\d+)$/);
  if (g) return `/play/${g[1]}?mode=ghost&puzzle=${g[2]}`;
  const m = name.match(/^play-(.+)-(daily|practice)$/);
  if (m) return `/play/${m[1]}?mode=${m[2]}`;
  const [section, ...rest] = name.split("-");
  const extra = rest.join("-");
  if (section === "categories" && extra) return `/categories/${extra}`;
  if (section === "explore" && extra) return `/explore?category=${extra}`;
  if (section === "leaderboards" && extra) return `/leaderboards?board=${extra}`;
  if (section === "leagues" && extra) return `/leagues?tab=${extra}`;
  if (section === "report" && extra) return `/report?week=${extra}`;
  return `/${section}`;
}
