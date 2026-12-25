"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CIcon } from "@/components/console/icons";
import { inSection, NAV } from "./nav";
import s from "./MobileTabBar.module.css";

/** The phone's three places, as a floating glass bar. Games get the full screen. */
export function MobileTabBar() {
  const pathname = usePathname();
  if (pathname.startsWith("/play/")) return null;
  return (
    <nav className={s.bar} aria-label="Main">
      {NAV.map((n) => {
        const active = inSection(pathname, n);
        return (
          <Link key={n.href} href={n.href} className={s.tab} data-active={active || undefined} aria-current={active ? "page" : undefined}>
            <CIcon name={n.icon} size={24} />
            <span>{n.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
