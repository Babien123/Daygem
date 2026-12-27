"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useState } from "react";
import { SoundToggle } from "@/components/platform/SoundToggle";
import { GhostIcon } from "@/components/ui/Glyphs";
import { Icon } from "@/components/ui/Icon";
import type { Ghost } from "@/platform/league";
import { fmt } from "@/platform/share";
import { valueAt } from "@/platform/timeline";
import type { CategoryId } from "@/platform/types";
import { Fog } from "./Fog";
import { playPaint } from "./palette";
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
export function PlayShell({ game, back, badge, count, children }: { game: Played; back: string; badge: ReactNode; /** Counting down: 3, 2, 1. The game isn't there yet. */ count?: number; children?: ReactNode }) {
  return (
    <div className={s.play} style={playPaint(game.id, game.category)} data-game={game.id}>
      <Fog />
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
            <span className={s.title} role="heading" aria-level={1}>
              {game.title}
            </span>
            <span className={s.badge}>{badge}</span>
            <SoundToggle className={s.round} testId="game-sound-toggle" />
          </div>
          {children}
        </>
      )}
    </div>
  );
}

/** Where the game itself goes: it gets all the height that is left. */
export function PlayFloor({ children }: { children: ReactNode }) {
  return <div className={s.floor}>{children}</div>;
}

/** Shown for the moment the game's code is on its way. */
export function PlayLoading({ title }: { title: string }) {
  return (
    <p className={s.loading} role="status">
      Loading {title}…
    </p>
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
    <div className={s.ghost} data-testid="ghost-bar" data-lead={lead >= 0 ? "you" : "ghost"}>
      <div className={s.ghostRow}>
        <span className={s.ghostYou}>
          You <b className="num">{fmt(you)}</b>
        </span>
        <span className={s.ghostLead}>{lead === 0 ? "Level" : lead > 0 ? `+${fmt(lead)} ahead` : `${fmt(-lead)} behind`}</span>
        <span className={s.ghostName}>
          <GhostIcon size={14} /> {ghost.kind === "you" ? "Your run" : ghost.name} <b className="num">{fmt(g)}</b>
        </span>
      </div>
      <div className={s.ghostTrack} aria-hidden>
        <span className={s.ghostFillYou} style={{ transform: `scaleX(${you / max})` }} />
        <span className={s.ghostFill} style={{ transform: `scaleX(${g / max})` }} />
        <span className={s.ghostTarget} style={{ left: `${(ghost.score / max) * 100}%` }} />
      </div>
    </div>
  );
}
