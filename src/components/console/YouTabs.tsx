"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useShownPath } from "@/components/swipe/pager-store";
import { useLeague } from "@/platform/useSocial";
import { useAmbient } from "./ambient";
import { applyLeagueLight } from "./league-light";
import s from "./YouTabs.module.css";

const TABS = [
  { href: "/profile", label: "Profile" },
  { href: "/leagues", label: "League" },
  { href: "/leaderboards", label: "Ranks" },
] as const;

export function useLeagueLight() {
  // No game or category in focus here: swiped in from Games, the You light takes over from the category's.
  useAmbient(null);
  const tier = useLeague()?.tier;
  useEffect(() => {
    if (tier === undefined) return;
    applyLeagueLight(tier);
    // Left in place when the page goes: only the You light uses them, and it is still fading out then.
  }, [tier]);
}

/** The league light for a page without the You tabs (archive, weekly report, daily, privacy). */
export function LeagueLight() {
  useLeagueLight();
  return null;
}

/** Everything about you lives under the You tab: your profile, your league and the leaderboards. */
export function YouTabs() {
  const path = useShownPath();
  useLeagueLight();
  return (
    <div className={s.bar}>
      <nav className={s.tabs} aria-label="You" data-testid="you-tabs">
        {TABS.map((t) => (
          <Link key={t.href} href={t.href} className={s.tab} aria-current={path.startsWith(t.href) ? "page" : undefined}>
            {t.label}
          </Link>
        ))}
      </nav>
      <Link href="/settings" className={s.gear} aria-label="Settings" title="Settings" data-testid="settings-link">
        <GearIcon />
      </Link>
    </div>
  );
}

function GearIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
      <circle cx="16" cy="7" r="2.6" />
      <circle cx="8" cy="17" r="2.6" />
    </svg>
  );
}

/** The small links a phone has no footer for. */
export function YouLinks() {
  return (
    <nav className={s.links} aria-label="More">
      <Link href="/archive">Archive</Link>
      <Link href="/report">Weekly report</Link>
      <Link href="/settings">Settings</Link>
      <Link href="/privacy">Privacy</Link>
    </nav>
  );
}
