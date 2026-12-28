"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, Spark, useBursts } from "@/games/kit/Juice";
import { SprintClock } from "@/games/kit/numbersKit";
import { sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Clear, scoreClear, SIZE, SumGame, TIME_MS } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./SumUp.module.css";

/** Middle of a place on the board, in %. */
const middle = (i: number): [number, number] => [((i % SIZE) + 0.5) * (100 / SIZE), (Math.floor(i / SIZE) + 0.5) * (100 / SIZE)];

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
  const [bursts, burst] = useBursts(12);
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
        next.forEach((x) => {
          const [cx, cy] = middle(g.board.findIndex((b) => b.id === x));
          burst({ x: cx, y: cy, tone: "great", sparks: 8, spread: 62 });
        });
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
    [sel, over, g, burst],
  );

  const chosen = sel.map((id) => g.board.findIndex((x) => x.id === id));

  return (
    <div className={s.game}>
      <GameHud round={clears.length} label="Sums" prompt={over ? "Time!" : "Tap numbers that add up to the target"} score={sumPoints(clears)} />
      <SprintClock left={left} total={TIME_MS} />
      <div className={`${k.duo} ${s.play}`}>
        <div className={k.fit}>
          <div className={`${k.stage} ${s.board}`}>
            <div className={s.grid} data-testid="sumup-grid">
              <svg className={s.wire} viewBox="0 0 100 100" aria-hidden>
                <polyline points={chosen.map((i) => middle(i).join(",")).join(" ")} />
              </svg>
              {g.board.map((t, i) => (
                <button
                  key={t.id}
                  type="button"
                  className={`${k.tile} ${s.tile}`}
                  style={{ ["--col" as string]: i % SIZE }}
                  data-tone={sel.includes(t.id) ? "hero" : undefined}
                  data-on={sel.includes(t.id) || undefined}
                  data-selected={sel.includes(t.id) || undefined}
                  data-dim={(over && !sel.includes(t.id)) || undefined}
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
              <Bursts bursts={bursts} />
            </div>
          </div>
        </div>
        <div className={s.info}>
          <div className={s.target} key={`t${clears.length}`} data-testid="sumup-target">
            <span className={s.label}>Target</span>
            <span className={`${s.big} num`}>{g.target}</span>
            {clears.length > 0 && <Spark tone="great" sparks={12} spread={90} />}
            {pop && (
              <span key={pop.n} className={s.pop}>
                +{pop.pts}
              </span>
            )}
          </div>
          <div className={s.sum} key={`b${bust}`} data-bust={bust > 0 || undefined}>
            <span className={s.label}>{sel.length ? chosen.map((i) => g.board[i]!.value).join(" + ") : "Your sum"}</span>
            <span className={`${s.big} num`}>{sum}</span>
            <span className={s.meter}>
              <span style={{ transform: `translateX(${(Math.min(1, sum / g.target) - 1) * 100}%)` }} />
            </span>
          </div>
        </div>
      </div>
      <p className={k.hint}>25 points per tile, so longer sums pay more. Go over and you start again.</p>
    </div>
  );
}
