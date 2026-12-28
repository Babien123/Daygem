"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { paint } from "@/components/play/palette";
import { GameHud } from "@/games/kit/GameHud";
import { ComboMeter } from "@/games/kit/Juice";
import { Burst } from "@/games/kit/numbersKit";
import { Orb } from "@/games/kit/Orb";
import { PointsLine } from "@/games/kit/PointsLine";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps } from "@/platform/types";
import { type Answer, createPairs, ROUND_MS, ROUNDS, scoreAnswer, valueText } from "./logic";
import s from "./WeighIn.module.css";

/** The quantity as you would write it by hand: a fraction one over the other, a long sum on two lines. */
function Quantity({ label }: { label: string }) {
  const line = (text: ReactNode, len: number, key?: string) => (
    <span key={key} className={s.line} style={{ ["--len" as string]: Math.max(3.7, len) }}>
      {text}
    </span>
  );
  const fraction = label.match(/^(\d+)\/(\d+)$/);
  if (fraction)
    return (
      <span className={s.fraction}>
        <span>{fraction[1]}</span>
        <svg viewBox="0 0 100 9" preserveAspectRatio="none" aria-hidden>
          <path d="M5 4.5H95" />
        </svg>
        <span>{fraction[2]}</span>
      </span>
    );
  const percent = label.match(/^(\d+%) of (\d+)$/);
  if (percent) return [line(percent[1], percent[1]!.length > 2 ? 4.4 : 3.7, "a"), <span key="b" className={s.of}>{`of ${percent[2]}`}</span>];
  const sum = label.match(/^(\d+ \+ \d+) (\+ \d+)$/);
  if (sum) return [line(sum[1], 7, "a"), line(sum[2], 7, "b")];
  const square = label.match(/^(\d+)²$/);
  if (square)
    return line(
      <>
        {square[1]}
        <sup>2</sup>
      </>,
      3.6,
    );
  return line(label, label.length);
}

export function WeighInGame({ seed, onFinish }: GameViewProps) {
  const pairs = useMemo(() => createPairs(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<0 | 1 | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [results, setResults] = useState<Answer[]>([]);
  const resultsRef = useRef<Answer[]>([]);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const p = pairs[index]!;
  const answered = picked !== null || timedOut;

  const record = useCallback((right: boolean) => {
    const a = scoreAnswer(right, performance.now() - askedAt.current, streakOf(resultsRef.current, (x) => x.right));
    resultsRef.current = [...resultsRef.current, a];
    setResults(resultsRef.current);
  }, []);

  // Seven seconds a pair, until it is answered.
  useEffect(() => {
    if (!gameStart.current) gameStart.current = performance.now();
    askedAt.current = performance.now();
  }, [index]);
  useEffect(() => {
    if (answered) return;
    const id = window.setTimeout(
      () => {
        setTimedOut(true);
        record(false);
      },
      Math.max(0, askedAt.current + ROUND_MS - performance.now()),
    );
    return () => window.clearTimeout(id);
  }, [index, answered, record]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) {
      // All at once: the next pair must never be seen with this one's answer on it.
      setPicked(null);
      setTimedOut(false);
      setIndex(index + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ perfect: all.every((a) => a.right), score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    if (!answered) return;
    const id = window.setTimeout(next, picked === p.bigger ? 750 : 1500);
    return () => window.clearTimeout(id);
  }, [answered, next, picked, p.bigger]);

  const pick = (side: 0 | 1) => {
    if (answered) return;
    setPicked(side);
    record(side === p.bigger);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") pick(0);
      if (e.key === "ArrowRight") pick(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const res = answered ? results[index] : undefined;
  const streak = streakOf(results, (x) => x.right);
  const tilt = answered ? (p.bigger === 0 ? "left" : "right") : undefined;
  const sides = [p.left, p.right];
  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          res ? (
            <PointsLine points={res.points} parts={["100 right", `${res.speed} speed`]} multiplier={res.mult} missText={timedOut ? "Too slow" : "The other one"} />
          ) : streak >= 2 ? (
            <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
          ) : (
            "Which is bigger?"
          )
        }
        score={sumPoints(results)}
        timer={!answered ? { key: `t${index}`, ms: ROUND_MS } : null}
        wins={results.map((r) => r.right)}
      />
      <div className={`${k.stage} ${s.stage}`} data-result={res ? (res.right ? "right" : "wrong") : undefined}>
        <div className={s.verdict} data-open={answered || undefined}>
          <b className="num">{answered && valueText(p.left)}</b>
          <span className={s.sign} key={`s${index}-${answered}`}>
            <Orb hue={answered ? (res?.right ? "green" : "orange") : "gold"} label={answered ? (p.bigger === 0 ? ">" : "<") : "?"} />
          </span>
          <b className="num">{answered && valueText(p.right)}</b>
        </div>
        <svg className={s.floor} viewBox="0 0 400 80" preserveAspectRatio="none" aria-hidden>
          <ellipse cx="200" cy="34" rx="196" ry="33" className={s.floorA} />
          <ellipse cx="200" cy="34" rx="140" ry="22" className={s.floorB} />
          <ellipse cx="200" cy="34" rx="80" ry="12" className={s.floorA} />
        </svg>
        <svg className={s.fulcrum} viewBox="0 0 120 100" aria-hidden>
          <defs>
            <linearGradient id="weighin-fulcrum" x1="0" y1="0" x2=".7" y2="1">
              <stop offset="0" stopColor="#a9c0ea" />
              <stop offset="1" stopColor="#5a73ae" />
            </linearGradient>
          </defs>
          <path d="M60 8 110 92Q112 98 105 98H15Q8 98 10 92Z" fill="#33457c" />
          <path d="M60 4 109 86Q111 92 104 92H16Q9 92 11 86Z" fill="url(#weighin-fulcrum)" />
          <path d="M57 15 20 79" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".7" fill="none" />
        </svg>
        <div className={s.arm} data-tilt={tilt}>
          <span className={s.plank} aria-hidden />
          <div className={s.pair} key={index} data-testid="weighin-pair" data-bigger={p.bigger}>
            {sides.map((side, i) => {
              const state = answered ? (i === p.bigger ? "bigger" : picked === i ? "wrong" : "smaller") : undefined;
              return (
                <button
                  key={i}
                  type="button"
                  className={`${k.tile} ${s.block}`}
                  style={paint(state === "bigger" ? "green" : state === "wrong" ? "orange" : i === 0 ? "gold" : "ice")}
                  data-side={i === 0 ? "left" : "right"}
                  data-state={state}
                  onClick={() => pick(i as 0 | 1)}
                  disabled={answered}
                  aria-label={side.label}
                >
                  <span className={`${s.label} num`}>
                    <Quantity label={side.label} />
                  </span>
                  <span className={`${k.keycap} ${s.key}`}>{i === 0 ? "←" : "→"}</span>
                  {state === "bigger" && picked === i && <Burst k={index + 1} big color="#ffc845" />}
                  {picked === i && <span className={s.mark}>{state === "bigger" ? "✓" : "✗"}</span>}
                </button>
              );
            })}
          </div>
          <span className={s.bolt} aria-hidden />
        </div>
        {answered && (
          <span className={s.dust} data-side={tilt} key={`d${index}`} aria-hidden>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span key={i} style={{ ["--x" as string]: `${(i - 2.5) * 34}px`, ["--y" as string]: `${-14 - ((i * 13) % 26)}px`, ["--d" as string]: `${16 + ((i * 7) % 12)}px` }} />
            ))}
          </span>
        )}
      </div>
      <p className={`${k.hint} ${s.hint}`}>
        Tap the bigger side.<span className={k.keys}> Or press ← or →.</span> No ties, ever.
      </p>
    </div>
  );
}
