import { SITE } from "./config";

/**
 * Seasons: one per calendar month, starting with the launch month. Each has its own name, colour and
 * set of achievements, so there's always something new to chase. Permanent achievements carry over.
 */

export interface Season {
  number: number;
  name: string;
  /** First and last date key (inclusive). */
  start: string;
  end: string;
  /** Accent colour for its badges. */
  color: string;
  monthLabel: string;
}

const NAMES: { name: string; color: string }[] = [
  { name: "First Light", color: "#a78bfa" },
  { name: "Frostline", color: "#7cc4ff" },
  { name: "Ember", color: "#ff8a5c" },
  { name: "Bloom", color: "#f472b6" },
  { name: "Tidewater", color: "#38d9c0" },
  { name: "Solstice", color: "#ffd166" },
  { name: "Highland", color: "#8bd17c" },
  { name: "Afterglow", color: "#ff9f7a" },
  { name: "Harvest", color: "#e6b35a" },
  { name: "Lantern", color: "#f59e0b" },
  { name: "Nightfall", color: "#8b9cff" },
  { name: "Aurora", color: "#5eead4" },
];

const [LY, LM] = SITE.launchDate.split("-").map(Number) as [number, number];

export function seasonOfDate(dateKey: string): Season {
  const [y, m] = dateKey.split("-").map(Number) as [number, number];
  return seasonByNumber((y - LY) * 12 + (m - LM) + 1);
}

export function seasonByNumber(n: number): Season {
  const number = Math.max(1, n);
  const monthIndex = LM - 1 + number - 1;
  const y = LY + Math.floor(monthIndex / 12);
  const m = (monthIndex % 12) + 1;
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const mm = String(m).padStart(2, "0");
  const meta = NAMES[(number - 1) % NAMES.length]!;
  return {
    number,
    name: meta.name,
    color: meta.color,
    start: `${y}-${mm}-01`,
    end: `${y}-${mm}-${String(last).padStart(2, "0")}`,
    monthLabel: new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" }),
  };
}

/** Whole days left in the season, counting today. */
export function daysLeft(season: Season, todayKey: string): number {
  const ms = Date.parse(`${season.end}T00:00:00Z`) - Date.parse(`${todayKey}T00:00:00Z`);
  return Math.max(0, Math.round(ms / 86_400_000) + 1);
}
