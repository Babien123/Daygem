import "./migrate-storage";
/** Product-level constants. The brand name lives here and nowhere else. */
export const SITE = {
  name: "Daygem",
  tagline: "A few minutes of play, every day. Compare with everyone.",
  /** Shown under the home page on Google. */
  searchDescription: "New daily challenges and 200+ quick games: geography, memory, reaction, logic, words and more. Free in your browser, no sign-up.",
  /** Puzzle No. 1 is this local calendar date. */
  launchDate: "2026-12-15",
  /** Number of challenges in the Daily Set. Recommended: 3 at launch, 5 later. */
  dailySetSize: 3,
  /** Categories that always get a slot in the Daily Set, in this order. */
  dailyFeatured: ["geography", "memory"] as readonly string[],
  /**
   * The public address (e.g. "https://daygem.app"). Share links and page metadata use it.
   * Set NEXT_PUBLIC_SITE_URL in Vercel once the domain is connected; until then share links use the
   * address the page is open on.
   */
  publicUrl: (process.env.NEXT_PUBLIC_SITE_URL || null) as string | null,
  /** Where people can write about their data (privacy page). Set NEXT_PUBLIC_CONTACT_EMAIL in Vercel. */
  contactEmail: (process.env.NEXT_PUBLIC_CONTACT_EMAIL || null) as string | null,
  /**
   * How long a league season lasts before players move up or down: "week" (every Monday, Gustav's
   * choice 2026-12-18) or "month". Change it here, or with NEXT_PUBLIC_LEAGUE_PERIOD in Vercel.
   */
  leaguePeriod: (process.env.NEXT_PUBLIC_LEAGUE_PERIOD === "month" ? "month" : "week") as "week" | "month",
} as const;

/** A link for share texts and cards: the public address if set, else this site if it's a real web address. */
export function shareLink(path = ""): string | null {
  if (SITE.publicUrl) return `${SITE.publicUrl.replace(/\/$/, "")}${path}`;
  if (typeof window === "undefined") return null;
  const { protocol, hostname, origin } = window.location;
  if (!protocol.startsWith("http") || /claude|usercontent|sandbox/.test(hostname)) return null;
  return `${origin}${path}`;
}

