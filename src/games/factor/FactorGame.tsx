"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { ComboMeter } from "@/games/kit/Juice";
import { Burst, SprintClock, SprintEnd, useSprint } from "@/games/kit/numbersKit";
import { Orb } from "@/games/kit/Orb";
import { PointsLine } from "@/games/kit/PointsLine";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Crack, createTargets, PENALTY_MS, PRIMES_BY, scoreCrack, TIME_BY } from "./logic";
import { IceBlock, Shards } from "./Ice";
import s from "./Factor.module.css";

const NEXT_MS = 520;

export function FactorGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const targets = useMemo(() => createTargets(seed, difficulty), [seed, difficulty]);
  const primes = PRIMES_BY[difficulty];
  const TOTAL = TIME_BY[difficulty];
  const [index, setIndex] = useState(0);
  const [found, setFound] = useState<number[]>([]);
  const [misses, setMisses] = useState(0);
  const [cracks, setCracks] = useState<Crack[]>([]);
  const [solved, setSolved] = useState(false);
  const [over, setOver] = useState(false);
  const [wrong, setWrong] = useState<{ p: number; n: number } | null>(null);
  const [flash, setFlash] = useState<{ key: number; text: string; good: boolean } | null>(null);
  /** The last block to burst, and the number that was on it. */
  const [burst, setBurst] = useState({ n: 0, value: 0, big: false });
  const cracksRef = useRef<Crack[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const t = targets[Math.min(index, targets.length - 1)]!;
  const left = found.reduce((a, p) => a / p, t.n);

  const sprint = useSprint(TOTAL, () => setOver(true));

  useEffect(() => {
    gameStart.current = performance.now();
    shownAt.current = performance.now();
  }, []);

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const all = cracksRef.current;
      onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
    }, 1600);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  // After a crack, move on to the next number.
  useEffect(() => {
    if (!solved || over) return;
    const id = window.setTimeout(() => {
      setFound([]);
      setMisses(0);
      setSolved(false);
      setIndex((i) => i + 1);
      shownAt.current = performance.now();
    }, NEXT_MS);
    return () => window.clearTimeout(id);
  }, [solved, over]);

  const tap = useCallback(
    (p: number) => {
      if (over || solved) return;
      if (left % p !== 0) {
        setMisses((m) => m + 1);
        setWrong((w) => ({ p, n: (w?.n ?? 0) + 1 }));
        sprint.adjust(-PENALTY_MS);
        setFlash((f) => ({ key: (f?.key ?? 0) + 1, text: `−${PENALTY_MS / 1000}s`, good: false }));
        sfx.wrong();
        return;
      }
      const nextFound = [...found, p];
      setFound(nextFound);
      if (left / p === 1) {
        const c = scoreCrack(t, performance.now() - shownAt.current, misses, streakOf(cracksRef.current, (x) => x.clean));
        cracksRef.current = [...cracksRef.current, c];
        setCracks(cracksRef.current);
        setSolved(true);
        setBurst((b) => ({ n: b.n + 1, value: left, big: t.factors.length >= 4 }));
        if (index + 1 >= targets.length) setOver(true);
      } else sfx.hit(nextFound.length);
    },
    [over, solved, left, found, t, misses, index, targets.length, sprint],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (n >= 1 && n <= primes.length) tap(primes[n - 1]!);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tap, primes]);

  const last = cracks[cracks.length - 1];
  const streak = streakOf(cracks, (c) => c.clean);

  return (
    <div className={s.game}>
      <GameHud
        round={cracks.length}
        label="Cracked"
        prompt={
          over ? (
            "Time!"
          ) : solved && last ? (
            <PointsLine points={last.points} parts={[`${last.factors * 30 + 10} for ${last.factors} primes`, ...(last.speed ? [`${last.speed} speed`] : [])]} multiplier={last.multiplier} />
          ) : streak >= 2 ? (
            <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
          ) : (
            "Split it into primes"
          )
        }
        score={sumPoints(cracks)}
      />
      <SprintClock left={sprint.left} total={TOTAL} flash={flash} />
      <div className={k.duo}>
        <div className={`${k.stage} ${s.stage}`} data-testid="factor-stage" data-n={t.n} data-left={left} data-factors={t.factors.join(",")} data-solved={solved || undefined}>
          {!over ? (
            <>
              <div className={s.trail} key={`t${index}`} data-many={found.length > 4 || undefined}>
                <b className="num">{t.n}</b>
                <span className={s.sign}>=</span>
                {found.flatMap((p, i) => [
                  ...(i > 0 ? [<span key={`x${i}`} className={s.sign}>×</span>] : []),
                  <span key={i} className={s.ball}>
                    <Orb hue="gold" label={p} />
                  </span>,
                ])}
                {!solved && <span className={s.gap}>{found.length > 0 && <span className={s.sign}>×</span>}?</span>}
              </div>
              <div className={s.block} data-shake={wrong ? (wrong.n % 2 ? "a" : "b") : undefined}>
                {!solved ? (
                  <span key={index} className={s.drop}>
                    <span key={found.length} className={s.jolt} data-hit={found.length > 0 || undefined}>
                      <IceBlock value={left} cracks={Math.min(7, found.length * 2)} />
                    </span>
                  </span>
                ) : (
                  <span key={`done${index}`} className={`${s.done} num`}>
                    {t.n}
                  </span>
                )}
                {burst.n > 0 && (
                  <span key={`b${burst.n}`} className={s.debris}>
                    <Shards value={burst.value} />
                  </span>
                )}
                <Burst k={burst.n} big={burst.big} color="#ffc845" />
              </div>
            </>
          ) : (
            <SprintEnd facts={[[cracks.length, "cracked"], [cracks.filter((c) => c.clean).length, "clean", "good"]]} />
          )}
        </div>
        <div className={s.side}>
          <div className={s.primes} data-count={primes.length}>
            {primes.map((p, i) => (
              <button
                key={p}
                type="button"
                className={s.prime}
                data-wrong={wrong?.p === p || undefined}
                onPointerDown={(e) => {
                  if (e.pointerType === "mouse" && e.button !== 0) return;
                  e.preventDefault();
                  tap(p);
                }}
                onClick={(e) => e.detail === 0 && tap(p)}
                disabled={over}
                aria-label={`Prime ${p}`}
              >
                <Orb hue={over ? "indigo" : "gold"} label={p} />
                {wrong?.p === p && (
                  <span key={wrong.n} className={s.no}>
                    <Orb hue="ruby" label={p} />
                  </span>
                )}
                <span className={`${k.keycap} ${s.key}`}>{i + 1}</span>
              </button>
            ))}
          </div>
          <p className={`${k.hint} ${s.hint}`}>A prime that doesn&apos;t divide costs {PENALTY_MS / 1000} seconds. Clean cracks build the combo.</p>
        </div>
      </div>
    </div>
  );
}
