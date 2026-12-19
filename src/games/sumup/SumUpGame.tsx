"use client";

import { Spark } from "@/games/kit/Juice";

import { useCallback, useEffect, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Clear, scoreClear, SIZE, SumGame, TIME_MS } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./SumUp.module.css";

export function SumUpGame({ seed, onFinish }: GameViewProps) {
  const game = useRef<SumGame | null>(null);
  if (!game.current) game.current = new SumGame(seed);
  const g = game.current;
  const [, force] = useState(0);
  const [sel, setSel] = useState<number[]>([]);
  const [clears, setClears] = useState<Clear[]>([]);
  const [left, setLeft] = useState(TIME_MS);
  const [over, setOver] = useState(false);
  const [bust, setBust] = useState(0);
  const [pop, setPop] = useState<{ n: number; pts: number } | null>(null);
  const clearsRef = useRef<Clear[]>([]);
  const gameStart = useRef(0);
  const finished = useRef(false);

  useEffect(() => {
    gameStart.current = performance.now();
    const end = performance.now() + TIME_MS;
    let raf = 0;
    const tick = () => {
      const t = end - performance.now();
      setLeft(Math.max(0, t));
      if (t <= 0) {
        sfx.timeUp();
        return setOver(true);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const all = clearsRef.current;
      onFinish({
        score: sumPoints(all),
        rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }, 1800);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  const sum = sel.reduce((t, id) => t + (g.board.find((x) => x.id === id)?.value ?? 0), 0);

  const tap = useCallback(
    (id: number) => {
      if (over) return;
      if (sel.includes(id)) {
        sfx.back();
        return setSel(sel.filter((x) => x !== id));
      }
      const next = [...sel, id];
      const total = next.reduce((t, x) => t + (g.board.find((b) => b.id === x)?.value ?? 0), 0);
      if (total === g.target) {
        const c = scoreClear(next.length);
        clearsRef.current = [...clearsRef.current, c];
        setClears(clearsRef.current);
        setPop({ n: clearsRef.current.length, pts: c.points });
        sfx.correct(Math.min(5, next.length - 2));
        g.clear(next);
        setSel([]);
        force((n) => n + 1);
      } else if (total > g.target) {
        setBust((b) => b + 1);
        sfx.wrong();
        setSel([]);
      } else {
        sfx.select(next.length);
        setSel(next);
      }
    },
    [sel, over, g],
  );

  const secs = Math.ceil(left / 1000);

  return (
    <div className={s.game}>
      <GameHud round={clears.length} label="Sums" prompt={over ? "Time!" : "Tap numbers that add up to the target"} score={sumPoints(clears)} timer={null} />
      <div className={s.clock} data-low={secs <= 10 || undefined}>
        <span className={s.bar} style={{ transform: `scaleX(${left / TIME_MS})` }} />
        <span className={`${s.secs} num`}>{secs}s</span>
      </div>
      <div className={s.targetRow}>
        <div className={s.target} key={`t${clears.length}`} data-testid="sumup-target">
          <span className="eyebrow">Target</span>
          <span className={`${s.targetNum} num`}>{g.target}</span>
          {clears.length > 0 && <Spark tone="good" sparks={12} spread={70} />}
        </div>
        <div className={s.sum} key={`b${bust}`} data-bust={bust > 0 || undefined}>
          <span className="eyebrow">Your sum</span>
          <span className={`${s.sumNum} num`} data-close={sum > 0 && g.target - sum <= 3 || undefined}>
            {sum}
          </span>
          <span className={s.meter}>
            <span style={{ transform: `scaleX(${Math.min(1, sum / g.target)})` }} />
          </span>
        </div>
        {pop && (
          <span key={pop.n} className={s.pop}>
            +{pop.pts}
          </span>
        )}
      </div>
      <div className={s.grid} style={{ gridTemplateColumns: `repeat(${SIZE}, 1fr)` }} data-over={over || undefined} data-testid="sumup-grid">
        {g.board.map((t) => (
          <button
            key={t.id}
            type="button"
            className={s.tile}
            data-selected={sel.includes(t.id) || undefined}
            onPointerDown={(e) => {
              e.preventDefault();
              tap(t.id);
            }}
            data-value={t.value}
            aria-label={`${t.value}`}
          >
            <span className="num">{t.value}</span>
          </button>
        ))}
      </div>
      <p className={s.hint}>Any number of tiles. 25 points per tile used, so longer sums pay more. Go over and your selection resets.</p>
    </div>
  );
}
