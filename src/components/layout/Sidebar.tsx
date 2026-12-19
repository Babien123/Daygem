"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Icon } from "@/components/ui/Icon";
import { CATEGORIES, categoryHref } from "@/platform/categories";
import type { CategoryId } from "@/platform/types";
import { Logo } from "./LiveLogo";
import { isActive, NAV } from "./nav";
import s from "./Sidebar.module.css";

/** Desktop left sidebar: main navigation and every category with its game count. */
export function Sidebar({ counts }: { counts: Partial<Record<CategoryId, number>> }) {
  return (
    <aside className={s.side}>
      <div className={s.inner}>
        <Link href="/" className={s.brand}>
          <Logo height={26} />
          <span className="sr-only"> home</span>
        </Link>
        <Suspense fallback={<SideNav counts={counts} pathname="" category={null} />}>
          <LiveSideNav counts={counts} />
        </Suspense>
      </div>
    </aside>
  );
}

function LiveSideNav({ counts }: { counts: Partial<Record<CategoryId, number>> }) {
  const pathname = usePathname();
  const params = useSearchParams();
  return <SideNav counts={counts} pathname={pathname} category={params.get("category")} />;
}

function SideNav({ counts, pathname, category }: { counts: Partial<Record<CategoryId, number>>; pathname: string; category: string | null }) {
  return (
    <>
      <nav className={s.nav} aria-label="Sections">
        {NAV.map((n) => {
          const on = isActive(pathname, n.href);
          return (
            <Link key={n.href} href={n.href} className={s.item} data-active={on || undefined} aria-current={on ? "page" : undefined}>
              <Icon name={n.icon} size={18} />
              {n.label}
            </Link>
          );
        })}
      </nav>
      <nav className={s.cats} aria-label="Browse by category">
        <div className={`eyebrow ${s.head}`}>Categories</div>
        {CATEGORIES.filter((c) => counts[c.id]).map((c) => {
          const on = pathname === categoryHref(c.id) || (pathname === "/explore" && category === c.id);
          return (
            <Link key={c.id} href={categoryHref(c.id)} className={s.cat} data-active={on || undefined} aria-current={on ? "page" : undefined} title={c.blurb} style={{ ["--c" as string]: `var(--cat-${c.id})` }}>
              <i aria-hidden />
              <span className={s.catLabel}>{c.label}</span>
              <span className={`${s.count} num`}>{counts[c.id]}</span>
            </Link>
          );
        })}
      </nav>
      <div className={s.foot}>
        <Link href="/archive">Archive</Link>
        <Link href="/report">Weekly report</Link>
      </div>
    </>
  );
}
