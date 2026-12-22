"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import s from "./YouTabs.module.css";

const TABS = [
  { href: "/profile", label: "Profile" },
  { href: "/leagues", label: "League" },
  { href: "/leaderboards", label: "Ranks" },
] as const;

/** Everything about you lives under the You tab: your profile, your league and the leaderboards. */
export function YouTabs() {
  const path = usePathname();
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
