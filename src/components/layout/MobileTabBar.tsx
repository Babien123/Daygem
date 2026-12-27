"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { CIcon } from "@/components/console/icons";
import { onPageDrag, useShownPath } from "@/components/swipe/pager-store";
import { inSection, NAV } from "./nav";
import s from "./MobileTabBar.module.css";

/** The phone's three places, as a floating glass bar. Games get the full screen. */
export function MobileTabBar() {
  const pathname = useShownPath();
  const light = useRef<HTMLElement>(null);
  // While a page is being swiped the light under the tabs follows the finger.
  useEffect(
    () =>
      onPageDrag((tabs) => {
        const el = light.current;
        if (!el) return;
        if (tabs === null) {
          el.style.removeProperty("--drag");
          delete el.dataset.drag;
        } else {
          el.dataset.drag = "";
          el.style.setProperty("--drag", tabs.toFixed(4));
        }
      }),
    [],
  );
  const at = NAV.findIndex((n) => inSection(pathname, n));
  if (pathname.startsWith("/play/")) return null;
  return (
    <nav className={s.bar} aria-label="Main">
      <i ref={light} className={s.light} style={{ ["--at" as string]: Math.max(0, at) }} data-off={at < 0 || undefined} aria-hidden />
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
