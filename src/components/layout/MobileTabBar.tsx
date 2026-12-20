"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TabIcon, type TabIconName } from "@/components/mobile/TabIcons";
import { isActive } from "./nav";
import s from "./MobileTabBar.module.css";

/** The phone's five sections. Each is its own full-screen page; the Daily details live under Today. */
const TABS: readonly { href: string; label: string; icon: TabIconName; also?: string[] }[] = [
  { href: "/", label: "Today", icon: "today", also: ["/daily", "/archive", "/report"] },
  { href: "/explore", label: "Games", icon: "games", also: ["/categories"] },
  { href: "/leagues", label: "League", icon: "leagues" },
  { href: "/leaderboards", label: "Ranks", icon: "ranks" },
  { href: "/profile", label: "You", icon: "you" },
];

export function MobileTabBar() {
  const pathname = usePathname();
  if (pathname.startsWith("/play/")) return null; // games get the full screen
  return (
    <nav className={s.bar} aria-label="Main">
      {TABS.map((t) => {
        const active = isActive(pathname, t.href) || !!t.also?.some((h) => isActive(pathname, h));
        return (
          <Link key={t.href} href={t.href} className={s.tab} data-active={active || undefined} aria-current={active ? "page" : undefined}>
            <span className={s.icon}>
              <TabIcon name={t.icon} size={28} />
            </span>
            <span className={s.label}>{t.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
