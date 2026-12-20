"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AchievementBadge } from "@/components/ui/Glyphs";
import { gameById } from "@/games/registry";
import { type Achievement, allAchievements } from "@/platform/achievements";
import { newProgress } from "@/platform/new-games";
import { usePlayer, useResults, useToday } from "@/platform/hooks";
import { sfx } from "@/platform/sfx";
import s from "./AchievementToaster.module.css";

interface Toast {
  key: string;
  a: Pick<Achievement, "title" | "description" | "glyph">;
  color: string;
  eyebrow?: string;
  href?: string;
}

const isLive = (id: string) => gameById(id)?.status === "live";

/**
 * Pops a badge the moment an achievement unlocks, wherever you are: during a game's last
 * moments, on the results screen, or after adding a friend. Watches results and the player.
 */
export function AchievementToaster() {
  const results = useResults();
  const player = usePlayer();
  const today = useToday();
  const known = useRef<Set<string> | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const newLeft = useRef<number | null>(null);

  // The last untried game from the New shelf: a small "you've tried them all" moment.
  useEffect(() => {
    if (!today) return;
    const p = newProgress(today.dateKey, isLive, new Set(results.map((r) => r.gameId)));
    const left = p.total - p.tried;
    const before = newLeft.current;
    newLeft.current = left;
    // Only on the step from one left to none, so loading old results never sets it off.
    if (before !== 1 || left !== 0) return;
    sfx.sparkle();
    setToasts((t) => [
      ...t,
      {
        key: `newdone:${Date.now()}`,
        a: { title: "Every new game tried", description: `All ${p.total} new games played. More are on the way.`, glyph: "sparkle" },
        color: "#ffd36e",
        eyebrow: "New shelf cleared",
        href: "/",
      },
    ]);
  }, [results, today]);

  useEffect(() => {
    if (!today) return;
    const all = allAchievements({ results, today: today.puzzle, todayKey: today.dateKey, player, league: null });
    const list = [...all.seasonal, ...all.permanent];
    const done = new Set(list.filter((a) => a.done).map((a) => a.id));
    if (known.current === null) {
      known.current = done;
      return;
    }
    const fresh = list.filter((a) => a.done && !known.current!.has(a.id));
    known.current = done;
    if (!fresh.length) return;
    sfx.sparkle();
    setToasts((t) => [...t, ...fresh.slice(0, 3).map((a) => ({ key: `${a.id}:${Date.now()}`, a, color: a.season ? all.season.color : "#cfcfd8" }))]);
  }, [results, player, today]);

  useEffect(() => {
    if (!toasts.length) return;
    const id = window.setTimeout(() => setToasts((t) => t.slice(1)), 4200);
    return () => window.clearTimeout(id);
  }, [toasts]);

  // The live region stays mounted (even empty) so screen readers announce toasts as they arrive.
  return (
    <div className={s.stack} aria-live="polite">
      {toasts.slice(0, 3).map(({ key, a, color, eyebrow, href }) => (
        <Link key={key} href={href ?? "/profile#achievements"} className={s.toast} data-testid={eyebrow ? "new-done-toast" : "achievement-toast"}>
          <span className={s.badge}>
            <AchievementBadge glyph={a.glyph} color={color} done size={40} />
          </span>
          <span className={s.text}>
            <span className={s.eyebrow}>{eyebrow ?? "Achievement unlocked"}</span>
            <b>{a.title}</b>
            <span className={s.desc}>{a.description}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}
