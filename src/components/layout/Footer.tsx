"use client";

import Link from "next/link";
import { useLit } from "@/components/console/ambient";
import { Wordmark } from "./Logo";
import s from "./Footer.module.css";

export function Footer() {
  const lit = useLit();
  return (
    <footer className={s.footer} data-lit={lit}>
      <div className={s.inner}>
        <span className={s.brand}>
          <Wordmark height={15} />
        </span>
        <span className={s.note}>New challenges every day at local midnight. Same puzzles for everyone.</span>
        <nav className={s.links} aria-label="More">
          <Link href="/archive">Archive</Link>
          <Link href="/report">Weekly report</Link>
          <Link href="/leagues">Leagues</Link>
          <Link href="/settings">Settings</Link>
          <Link href="/privacy">Privacy</Link>
        </nav>
      </div>
    </footer>
  );
}
