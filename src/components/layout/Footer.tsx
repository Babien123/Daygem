import Link from "next/link";
import { SITE } from "@/platform/config";
import { LogoMark } from "./Logo";
import s from "./Footer.module.css";

export function Footer() {
  return (
    <footer className={s.footer}>
      <div className={s.inner}>
        <span className={s.brand}>
          <LogoMark size={16} /> {SITE.name}
        </span>
        <span className={s.note}>New challenges every day at local midnight. Same puzzles for everyone.</span>
        <nav className={s.links} aria-label="More">
          <Link href="/archive">Archive</Link>
          <Link href="/report">Weekly report</Link>
          <Link href="/leagues">Leagues</Link>
          <Link href="/privacy">Privacy</Link>
        </nav>
      </div>
    </footer>
  );
}
