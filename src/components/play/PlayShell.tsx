"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { SoundToggle } from "@/components/platform/SoundToggle";
import { Icon } from "@/components/ui/Icon";
import type { Ghost } from "@/platform/league";
import { fmt } from "@/platform/share";
import { valueAt } from "@/platform/timeline";
import type { CategoryId } from "@/platform/types";
import { missingHeight } from "./floor";
import { Fog } from "./Fog";
import { playPaint, skyOf } from "./palette";
import s from "./PlayShell.module.css";

interface Played {
  id: string;
  title: string;
  category: CategoryId;
}

/**
 * The room a game is played in, from the countdown to the last answer: the light behind it (Fog), the bar at
 * the top, and the colours every game draws with (PlayShell.module.css says which, palette.ts says what).
 * On phones it fills the screen, and the game inside it stretches to the bottom.
 */
export function PlayShell({ game, back, badge, count, goal, children }: { game: Played; back: string; badge: ReactNode; /** Counting down: 3, 2, 1. The game isn't there yet. */ count?: number; /** Lies over the bar while there is something to say (GoalLine). */ goal?: ReactNode; children?: ReactNode }) {
  const sky = skyOf(game.id, game.category);
  // The browser's own bars, and what shows when a phone lets you pull past the page's edge, are otherwise near black.
  useEffect(() => {
    const root = document.documentElement;
    const bars = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const before = bars?.content;
    root.style.setProperty("--play-page", sky);
    if (bars) bars.content = sky;
    return () => {
      root.style.removeProperty("--play-page");
      if (bars && before) bars.content = before;
    };
  }, [sky]);
  return (
    <div className={s.play} style={playPaint(game.id, game.category)} data-game={game.id}>
      <Fog quiet={game.category === "sound"} />
      {count !== undefined ? (
        <div className={s.countdown} aria-live="assertive">
          <span key={`r${count}`} className={s.wave} aria-hidden />
          <span key={count} className={`${s.count} num`}>
            {count}
          </span>
        </div>
      ) : (
        <>
          <div className={s.bar}>
            <Link href={back} className={s.round} aria-label="Quit game">
              <Icon name="close" size={18} />
            </Link>
            <Name>{game.title}</Name>
            <span className={s.badge}>{badge}</span>
            <SoundToggle className={s.round} testId="game-sound-toggle" />
            {goal}
          </div>
          {children}
        </>
      )}
    </div>
  );
}

/** The game's name. Where the bar is too narrow for a long one it gets smaller letters, not three dots. */
function Name({ children }: { children: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    const fit = () => {
      el.style.fontSize = "";
      if (el.scrollWidth <= el.clientWidth) return;
      const size = parseFloat(getComputedStyle(el).fontSize);
      el.style.fontSize = `${Math.max(14, Math.floor(((size * el.clientWidth) / el.scrollWidth) * 10) / 10 - 0.1)}px`;
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [children]);
  return (
    <span ref={ref} className={s.title} role="heading" aria-level={1}>
      {children}
    </span>
  );
}

/** The page's own margin at the bottom. What sticks out no further than that is still in view. */
const MARGIN = 14;

/**
 * Where the game itself goes: it gets all the height that is left, and the window never has to be scrolled. Should a game
 * still need more (a very small window, very large letters), the page grows, so that nothing is out of reach.
 */
export function PlayFloor({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    let raf = 0;
    let harmless = MARGIN; // a lid or a flag may stick out of its box without needing any room
    const look = () => {
      raf = 0;
      if ("grow" in el.dataset) return;
      const out = missingHeight(el);
      if (out <= harmless) return;
      const { offsetHeight } = el;
      el.dataset.grow = "";
      if (el.offsetHeight > offsetHeight + 1) return;
      delete el.dataset.grow;
      harmless = out;
    };
    const soon = () => {
      raf ||= requestAnimationFrame(look);
    };
    const again = () => {
      delete el.dataset.grow;
      soon();
    };
    const changes = new MutationObserver(soon);
    changes.observe(el, { childList: true, subtree: true, characterData: true });
    window.addEventListener("resize", again);
    soon(); // not at once: a game may first set itself more tightly (useTight)
    return () => {
      cancelAnimationFrame(raf);
      changes.disconnect();
      window.removeEventListener("resize", again);
    };
  }, []);
  return (
    <div ref={ref} className={s.floor} data-floor>
      {children}
    </div>
  );
}

/** Shown for the moment the game's code is on its way. */
export function PlayLoading({ title }: { title: string }) {
  return (
    <p className={s.loading} role="status">
      Loading {title}…
    </p>
  );
}

/** The ghost you race, in the other side's colour. It floats, and leans in while it leads. */
function Ghosty() {
  return (
    <svg viewBox="0 0 24 24" width={24} height={24} className={s.ghosty} aria-hidden>
      <path d="M12 1.8a8 8 0 0 0-8 8v12l2.7-2.1 2.65 2.1L12 19.7l2.65 2.1 2.65-2.1 2.7 2.1v-12a8 8 0 0 0-8-8Z" />
      <ellipse cx="9" cy="10" rx="2.1" ry="2.6" fill="#fff" />
      <ellipse cx="15" cy="10" rx="2.1" ry="2.6" fill="#fff" />
      <circle cx="8.4" cy="10.6" r="1.15" className={s.pupil} />
      <circle cx="14.4" cy="10.6" r="1.15" className={s.pupil} />
    </svg>
  );
}

/** You vs the ghost, live: the ghost's score grows at the pace of their run. */
export function GhostBar({ ghost, you, startedAt }: { ghost: Ghost; you: number; startedAt: number }) {
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(performance.now()), 200);
    return () => window.clearInterval(id);
  }, []);
  // The ghost replays their run: points land when they landed for them.
  const g = valueAt(ghost.timeline, now - startedAt);
  const lead = you - g;
  const max = Math.max(1, ghost.score, you);
  return (
    <div className={s.ghost} data-testid="ghost-bar" data-lead={lead === 0 ? "level" : lead > 0 ? "you" : "ghost"}>
      <div className={s.ghostRow}>
        <span className={s.ghostYou}>
          You <b className="num">{fmt(you)}</b>
        </span>
        <span className={s.ghostLead}>{lead === 0 ? "Level" : lead > 0 ? `+${fmt(lead)} ahead` : `${fmt(-lead)} behind`}</span>
        <span className={s.ghostName}>
          <Ghosty />
          <span className={s.ghostWho}>{ghost.kind === "you" ? "Your run" : ghost.name}</span> <b className="num">{fmt(g)}</b>
        </span>
      </div>
      <div className={s.ghostTrack} style={{ ["--goal" as string]: `${(ghost.score / max) * 100}%` }} aria-hidden>
        <span className={s.lane}>
          <span className={s.ghostFillYou} style={{ transform: `translateX(${(you / max - 1) * 100}%)` }} />
        </span>
        <span className={s.lane}>
          <span className={s.ghostFill} style={{ transform: `translateX(${(g / max - 1) * 100}%)` }} />
        </span>
      </div>
    </div>
  );
}
