"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { isActive, NAV } from "./nav";
import s from "./MobileTabBar.module.css";

export function MobileTabBar() {
  const pathname = usePathname();
  if (pathname.startsWith("/play/")) return null; // games get the full screen
  return (
    <nav className={s.bar} aria-label="Main">
      {NAV.filter((n) => n.mobile).map((n) => {
        const active = isActive(pathname, n.href) || (n.href === "/leaderboards" && isActive(pathname, "/leagues"));
        return (
          <Link key={n.href} href={n.href} className={s.tab} data-active={active || undefined} aria-current={active ? "page" : undefined}>
            <Icon name={n.icon} size={22} />
            <span>{n.short}</span>
          </Link>
        );
      })}
    </nav>
  );
}
