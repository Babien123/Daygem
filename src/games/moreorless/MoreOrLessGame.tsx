"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { paint } from "@/components/play/palette";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, ComboMeter, useBursts } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { comboMultiplier, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, type Country, createChain, DATA_YEAR, formatPop, ratioText, ROUND_MS, scoreStep, type Step, truth } from "./logic";
import { Platform } from "./Platform";
import s from "./MoreOrLess.module.css";

type Phase = "ask" | "reveal" | "over";
const REVEAL_MS = 1500;
const COUNT_MS = 700;
/** Where the country to beat stands, as a share of the board's height. */
const LEVEL = 0.52;

/** How high the new country's platform goes: always a clear step up or down, and further the bigger the gap. */
function levelOf(a: Country, b: Country) {
  const gap = Math.log2(b.pop / a.pop);
  return gap > 0 ? LEVEL + Math.min(0.18, 0.06 + gap * 0.05) : LEVEL - Math.min(0.14, 0.06 - gap * 0.04);
}

function useCountUp(target: number, run: boolean, key: string) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!run) {
      setV(0);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / COUNT_MS);
      setV(Math.round(target * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, run, key]);
  return v;
}

export function MoreOrLessGame({ seed, onFinish }: GameViewProps) {
  const chain = useMemo(() => createChain(seed), [seed]);
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<Phase>("ask");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [steps, setSteps] = useState<Step[]>([]);
  const stepsRef = useRef<Step[]>([]);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const [bursts, burst] = useBursts();
  const a = chain[i]!;
  const b = chain[i + 1];

  useEffect(() => {
    if (i === 0) gameStart.current = performance.now();
  }, [i]);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const all = stepsRef.current;
    onFinish({
      perfect: all.every((x) => x.correct),
      score: sumPoints(all),
      rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
      durationMs: Math.round(performance.now() - gameStart.current),
    });
  }, [onFinish]);

  const choose = useCallback(
    (ans: Answer | null) => {
      if (phase !== "ask" || !b) return;
      const streak = stepsRef.current.length; // the chain ends at the first miss, so every earlier step was right
      const st = scoreStep(a, b, ans, streak);
      stepsRef.current = [...stepsRef.current, st];
      setSteps(stepsRef.current);
      setAnswer(ans);
      setPhase(st.correct ? "reveal" : "over");
      if (st.correct) {
        sfx.correct(Math.min(5, streak));
        burst({ x: 74, y: 40, tone: streak % 5 === 4 ? "great" : "good", sparks: 20, spread: 120 });
      } else sfx.wrong();
    },
    [phase, a, b, burst],
  );

  // Question timer.
  useEffect(() => {
    if (phase !== "ask") return;
    const id = window.setTimeout(() => choose(null), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [phase, i, choose]);

  useEffect(() => {
    if (phase === "reveal") {
      const id = window.setTimeout(() => {
        if (i + 2 >= chain.length) {
          finish();
          return;
        }
        setI((n) => n + 1);
        setAnswer(null);
        setPhase("ask");
      }, REVEAL_MS);
      return () => window.clearTimeout(id);
    }
    if (phase === "over") {
      const id = window.setTimeout(finish, 2600);
      return () => window.clearTimeout(id);
    }
  }, [phase, i, chain.length, finish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowUp" || e.key.toLowerCase() === "m") choose("more");
      if (e.key === "ArrowDown" || e.key.toLowerCase() === "f") choose("fewer");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [choose]);

  const shownB = useCountUp(b?.pop ?? 0, phase !== "ask", `${i}`);
  const last = steps[steps.length - 1];
  const streak = steps.filter((x) => x.correct).length;
  const right = b && truth(a, b);

  return (
    <div className={s.game}>
      <GameHud
        round={streak}
        label="Streak"
        prompt={
          phase === "ask" ? (
            <>
              More or fewer people than <b className={s.beat}>{a.name}</b>?
            </>
          ) : phase === "reveal" ? (
            <PointsLine points={last!.points} parts={["100 right"]} multiplier={comboMultiplier(streak - 1)} silent />
          ) : (
            <Miss silent>{answer === null ? "Time's up" : `Wrong · streak ends at ${streak}`}</Miss>
          )
        }
        score={sumPoints(steps)}
        timer={phase === "ask" ? { key: `q${i}`, ms: ROUND_MS } : null}
      />
      <div className={k.duo}>
        <div className={`${k.stage} ${s.board}`} data-state={phase === "ask" ? "ask" : phase === "reveal" ? "right" : "wrong"}>
          <svg className={s.sky} viewBox="0 0 400 200" preserveAspectRatio="xMidYMin slice" aria-hidden>
            {[
              [40, 38, 1],
              [262, 22, 1.3],
              [170, 84, 0.8],
            ].map(([x, y, z], n) => (
              <g key={n} transform={`translate(${x} ${y}) scale(${z})`}>
                <path style={{ ["--i" as string]: n }} d="M14 34a11 11 0 0 1 2-21 16 16 0 0 1 30-5 13 13 0 0 1 22 8 9.5 9.5 0 0 1-1 18Z" fill="#fff" opacity="0.2" />
              </g>
            ))}
          </svg>
          <span className={s.glow} aria-hidden />
          {/* The one that has left, the two being compared, and the next one waiting outside, so each glides to its new place. */}
          {[i - 1, i, i + 1, i + 2].map((n) => {
            const c = chain[n];
            if (!c) return null;
            const asked = n === i + 1;
            return (
              <Platform
                key={n}
                country={c}
                index={n}
                at={n < i ? "gone" : n === i ? "left" : asked ? "right" : "next"}
                state={n <= i ? "known" : !asked || phase === "ask" ? "ask" : phase === "reveal" ? "right" : "wrong"}
                level={asked && phase !== "ask" ? levelOf(a, c) : LEVEL}
              >
                {n <= i ? (
                  <>
                    <span className={s.pop}>{c.pop.toLocaleString("en-US")}</span>
                    <span className={s.approx}>{formatPop(c.pop)}</span>
                  </>
                ) : !asked || phase === "ask" ? (
                  <span className={s.unknown} aria-hidden>
                    ?
                  </span>
                ) : (
                  <>
                    <span className={s.pop} data-testid="mol-b-pop">
                      {shownB.toLocaleString("en-US")}
                    </span>
                    <span className={s.approx} data-ratio>
                      {ratioText(a, c)}
                    </span>
                  </>
                )}
              </Platform>
            );
          })}
          <svg className={s.line} width="100%" height="4" aria-hidden>
            <path d="M0 2H3000" stroke="#fff" strokeWidth="3" strokeDasharray="1 10" strokeLinecap="round" />
          </svg>
          <Bursts bursts={bursts} />
        </div>
        <div className={s.side}>
          <div className={s.choices}>
            {(["more", "fewer"] as const).map((x) => (
              <button
                key={x}
                type="button"
                className={`${k.option} ${s.choice}`}
                data-kind={x}
                data-state={phase === "ask" ? "idle" : x === right ? "answer" : x === answer ? "picked" : "dim"}
                data-missed={phase === "over" || undefined}
                onClick={() => choose(x)}
                disabled={phase !== "ask"}
                style={paint(x === "more" ? "lime" : "pink")}
              >
                <svg viewBox="-64 -102 128 204" aria-hidden>
                  <path d="M0-96L58-30H26V84Q26 96 14 96H-14Q-26 96-26 84V-30H-58Z" fill="#fff" stroke="#fff" strokeWidth="8" strokeLinejoin="round" />
                </svg>
                {x === "more" ? "More" : "Fewer"}
                <span className={k.keycap} aria-hidden>
                  {x === "more" ? "↑" : "↓"}
                </span>
              </button>
            ))}
          </div>
          <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
          <p className={`${k.hint} ${s.hint}`}>One wrong answer ends the run. World Bank figures, {DATA_YEAR}.</p>
        </div>
      </div>
    </div>
  );
}
