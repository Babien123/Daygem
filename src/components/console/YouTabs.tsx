"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useShownPath } from "@/components/swipe/pager-store";
import { useLeague } from "@/platform/useSocial";
import { useAmbient } from "./ambient";
import s from "./YouTabs.module.css";

const TABS = [
  { href: "/profile", label: "Profile" },
  { href: "/leagues", label: "League" },
  { href: "/leaderboards", label: "Ranks" },
] as const;

/** Everything about you lives under the You tab: your profile, your league and the leaderboards. */
/**
 * The light behind the You pages takes its colours from your league (Quartz first, Diamond last), so
 * moving up a tier changes the whole room. Two colours per tier; the Ambient backdrop reads them.
 */
const LEAGUE_LIGHT: readonly (readonly [string, string])[] = [
  ["150, 96, 255", "40, 180, 235"], // Quartz: violet and ice
  ["255, 150, 40", "255, 80, 130"], // Topaz: amber and rose
  ["190, 70, 255", "255, 70, 190"], // Amethyst: purple and magenta
  ["20, 200, 130", "40, 170, 235"], // Emerald: green and teal
  ["50, 110, 255", "70, 220, 255"], // Sapphire: deep blue and cyan
  ["255, 50, 90", "255, 140, 60"], // Ruby: red and ember
  ["120, 230, 255", "200, 170, 255"], // Diamond: ice and lilac
];

export function YouTabs() {
  const path = useShownPath();
  // No game or category in focus here: swiped in from Games, the You light takes over from the category's.
  useAmbient(null);
  const tier = useLeague()?.tier;
  useEffect(() => {
    if (tier === undefined) return;
    const [a, b] = LEAGUE_LIGHT[tier] ?? LEAGUE_LIGHT[0]!;
    const root = document.documentElement;
    // Setting these makes the browser restyle the whole page: only when they really change.
    if (root.style.getPropertyValue("--you-a") === a) return;
    root.style.setProperty("--you-a", a);
    root.style.setProperty("--you-b", b);
    root.dataset.league = String(tier);
    // Left in place when the page goes: only the You light uses them, and it is still fading out then.
  }, [tier]);
  return (
    <nav className={s.tabs} aria-label="You" data-testid="you-tabs">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} className={s.tab} aria-current={path.startsWith(t.href) ? "page" : undefined}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

/** The small links a phone has no footer for. */
export function YouLinks() {
  return (
    <nav className={s.links} aria-label="More">
      <Link href="/archive">Archive</Link>
      <Link href="/report">Weekly report</Link>
      <Link href="/privacy">Privacy</Link>
    </nav>
  );
}
