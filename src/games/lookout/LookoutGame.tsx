"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { Burst, ComboChip, FloatGain, SprintClock, useSprintClock } from "@/games/kit/observation-fx";
import { sumPoints } from "@/games/kit/scoring";
import { comboLevel, sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { createRounds, describe, type Find, GAME_MS, PENALTY_MS, scoreFind } from "./logic";
import { IconArt } from "./Icon";
import s from "./Lookout.module.css";

export function LookoutGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [k, setK] = useState(0);
  const [finds, setFinds] = useState<Find[]>([]);
  const [streak, setStreak] = useState(0);
  const [over, setOver] = useState(false);
  const [wrong, setWrong] = useState<{ i: number; n: number } | null>(null);
  const [flash, setFlash] = useState<{ text: string; n: number } | null>(null);
  const [pop, setPop] = useState<{ x: number; y: number; text: string; n: number } | null>(null);
  const findsRef = useRef<Find[]>([]);
  const streakRef = useRef(0);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const n = useRef(0);
  const r = rounds[Math.min(k, rounds.length - 1)]!;

  const clock = useSprintClock(GAME_MS, !over, () => {
    sfx.timeUp();
    setOver(true);
  });

  useEffect(() => {
    gameStart.current = performance.now();
    shownAt.current = performance.now();
  }, []);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const all = findsRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [onFinish]);

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(finish, 2000);
    return () => window.clearTimeout(id);
  }, [over, finish]);

  const tap = (i: number) => {
    if (over) return;
    const id = ++n.current;
    const spot = r.spots[i]!;
    if (i === r.answer) {
      const f = scoreFind(performance.now() - shownAt.current, streakRef.current);
      streakRef.current += 1;
      setStreak(streakRef.current);
      findsRef.current = [...findsRef.current, f];
      setFinds(findsRef.current);
      sfx.correct(comboLevel(f.mult));
      setPop({ x: spot.x, y: spot.y, text: `+${f.points}`, n: id });
      setWrong(null);
      shownAt.current = performance.now();
      if (k + 1 >= rounds.length) setOver(true);
      else setK(k + 1);
      return;
    }
    clock.penalize(PENALTY_MS);
    streakRef.current = 0;
    setStreak(0);
    sfx.wrong();
    setWrong({ i, n: id });
    setFlash({ text: `−${PENALTY_MS / 1000}s`, n: id });
  };

  const size = `${(100 / r.cols) * 0.8}%`;
  return (
    <div className={s.game}>
      <GameHud
        round={finds.length}
        label="Found"
        prompt={over ? (k >= rounds.length - 1 ? "Eagle eyes!" : "Time!") : streak >= 2 ? <ComboChip streak={streak} mult={Math.min(1.5, 1 + streak * 0.1)} /> : "Find the match"}
        score={sumPoints(finds)}
        timer={null}
      />
      <SprintClock left={clock.left} total={GAME_MS} flash={flash} />
      <div className={s.wanted}>
        <span className={s.wantedLabel}>Find</span>
        <span key={k} className={s.wantedIcon} data-testid="lookout-target" data-describe={describe(r.target)}>
          <svg viewBox="-4 -4 108 108">
            <IconArt icon={r.target} id="t" />
          </svg>
        </span>
        <span className={s.wantedText}>{describe(r.target)}</span>
      </div>
      <div className={s.field} data-over={over || undefined} data-testid="lookout-field">
        <div key={k} className={s.crowd}>
          {r.spots.map((sp, i) => (
            <button
              key={i}
              type="button"
              className={s.icon}
              data-answer={i === r.answer ? "1" : undefined}
              data-wrong={(wrong?.i === i && wrong.n) || undefined}
              style={{ left: `${sp.x}%`, top: `${sp.y}%`, width: size, height: size, animationDelay: `${Math.round(sp.y * 2 + sp.x)}ms`, ["--tilt" as string]: `${sp.tilt}deg` }}
              onPointerDown={(e) => {
                e.preventDefault();
                tap(i);
              }}
              onClick={(e) => e.detail === 0 && tap(i)}
              aria-label={describe(sp)}
            >
              <svg viewBox="-4 -4 108 108">
                <IconArt icon={sp} id={`${k}-${i}`} />
              </svg>
            </button>
          ))}
        </div>
        {pop && (
          <>
            <Burst key={`b${pop.n}`} x={pop.x} y={pop.y} color="#a597ff" />
            <FloatGain key={`g${pop.n}`} x={pop.x} y={pop.y} text={pop.text} />
          </>
        )}
      </div>
      <p className={s.hint}>Same shape, same colour, same marking. Tilt doesn't matter. A wrong tap costs 2 seconds.</p>
    </div>
  );
}
