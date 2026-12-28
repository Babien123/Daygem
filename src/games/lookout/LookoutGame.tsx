"use client";

import { type CSSProperties, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import beside from "@/games/headcount/beside.module.css";
import { GameHud } from "@/games/kit/GameHud";
import { Burst, ComboChip, FloatGain, SprintClock, useSprintClock } from "@/games/kit/observation-fx";
import { sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { Toy } from "@/games/pairs/toys";
import toys from "@/games/pairs/toys.module.css";
import { comboLevel, sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { COLOR_NAMES, createRounds, describe, type Find, GAME_MS, type Icon, MARKS, PENALTY_MS, scoreFind, SHAPES } from "./logic";
import s from "./Lookout.module.css";

function Piece({ icon }: { icon: Icon }) {
  const mark = MARKS[icon.mark]!;
  return <Toy shape={SHAPES[icon.shape]!} colour={COLOR_NAMES[icon.color]!} mark={mark === "plain" ? undefined : mark} outline className={s.piece} />;
}

/** The magnifying glass from the cover: it holds what you are looking for, and jumps to it when you find it. */
function Glass({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <span className={`${s.glass} ${className ?? ""}`} style={style}>
      <svg viewBox="0 0 120 120" className={toys.keeps} aria-hidden>
        <defs>
          <linearGradient id="lookout-gold" gradientUnits="userSpaceOnUse" x1="10" y1="0" x2="80" y2="100">
            <stop offset="0" stopColor="#ffcb4a" />
            <stop offset="0.45" stopColor="#ffb51f" />
            <stop offset="1" stopColor="#c96a04" />
          </linearGradient>
          <radialGradient id="lookout-lens" cx="0.4" cy="0.3" r="0.8">
            <stop offset="0" stopColor="var(--room-a)" />
            <stop offset="1" stopColor="var(--room-lo)" />
          </radialGradient>
        </defs>
        <path d="M84 87 L108 111" stroke="#a34a00" strokeWidth="17" strokeLinecap="round" />
        <path d="M83 83 L108 108" stroke="url(#lookout-gold)" strokeWidth="15" strokeLinecap="round" />
        <circle cx="50" cy="54" r="44" fill="none" stroke="#a34a00" strokeWidth="9" />
        <circle cx="50" cy="50" r="44" fill="url(#lookout-lens)" stroke="url(#lookout-gold)" strokeWidth="9" />
        <path d="M17 41 A35 35 0 0 1 37 18" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.85" />
      </svg>
      <span className={s.sample}>{children}</span>
    </span>
  );
}

export function LookoutGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [at, setAt] = useState(0);
  const [finds, setFinds] = useState<Find[]>([]);
  const [streak, setStreak] = useState(0);
  const [over, setOver] = useState(false);
  const [wrong, setWrong] = useState<{ i: number; n: number } | null>(null);
  const [flash, setFlash] = useState<{ text: string; n: number } | null>(null);
  const [pop, setPop] = useState<{ x: number; y: number; text: string; n: number; icon: Icon } | null>(null);
  const findsRef = useRef<Find[]>([]);
  const streakRef = useRef(0);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const n = useRef(0);
  const r = rounds[Math.min(at, rounds.length - 1)]!;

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
      setPop({ x: spot.x, y: spot.y, text: `+${f.points}`, n: id, icon: spot });
      setWrong(null);
      shownAt.current = performance.now();
      if (at + 1 >= rounds.length) setOver(true);
      else setAt(at + 1);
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
        prompt={over ? (at >= rounds.length - 1 ? "Eagle eyes!" : "Time!") : streak >= 2 ? <ComboChip streak={streak} mult={Math.min(1.5, 1 + streak * 0.1)} /> : "Find the match"}
        score={sumPoints(finds)}
      />
      <SprintClock left={clock.left} total={GAME_MS} flash={flash} />
      <div className={s.play}>
        <div className={`${s.wanted} ${beside.roomy}`} key={`w${at}`} data-testid="lookout-target" data-describe={describe(r.target)}>
          <Glass>
            <Piece icon={r.target} />
          </Glass>
          <span className={s.what}>{describe(r.target)}</span>
        </div>
        <div className={`${k.fit} ${s.fit}`}>
          <div className={`${k.stage} ${s.field}`} data-over={over || undefined} data-testid="lookout-field">
            <div key={at} className={s.crowd}>
              {r.spots.map((sp, i) => (
                <button
                  key={i}
                  type="button"
                  className={s.icon}
                  data-answer={i === r.answer ? "1" : undefined}
                  data-wrong={(wrong?.i === i && wrong.n) || undefined}
                  style={{ left: `${sp.x}%`, top: `${sp.y}%`, width: size, height: size, animationDelay: `${Math.round(sp.y * 2 + sp.x)}ms`, "--tilt": `${sp.tilt}deg` } as CSSProperties}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    tap(i);
                  }}
                  onClick={(e) => e.detail === 0 && tap(i)}
                  aria-label={describe(sp)}
                >
                  <Piece icon={sp} />
                </button>
              ))}
            </div>
            {pop && (
              <>
                <Glass key={`l${pop.n}`} className={s.found} style={{ left: `${pop.x}%`, top: `${pop.y}%` }}>
                  <Piece icon={pop.icon} />
                </Glass>
                <Burst key={`b${pop.n}`} x={pop.x} y={pop.y} />
                <FloatGain key={`g${pop.n}`} x={pop.x} y={pop.y} text={pop.text} tone="big" />
              </>
            )}
          </div>
        </div>
        <p className={`${k.hint} ${beside.hint} ${beside.roomy} ${s.help}`}>Same shape, same colour, same marking. Tilt doesn't matter. A wrong tap costs 2 seconds.</p>
      </div>
    </div>
  );
}
