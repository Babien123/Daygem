"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { FloatText, Sparks } from "@/games/kit/ReactionFx";
import { comboMultiplier, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { Arrow, ArrowPaint, type Tone } from "./Art";
import { type Answer, createTrials, type Dir, type Kind, scoreAnswer, TRIALS } from "./logic";
import { Sky } from "./Sky";
import s from "./Arrows.module.css";

type Phase = "wait" | "show" | "over";
const KEYS: Record<string, Dir> = { ArrowLeft: "left", ArrowRight: "right", a: "left", A: "left", d: "right", D: "right", f: "left", F: "left", j: "right", J: "right" };
const SWIPE_PX = 28;

export function ArrowsGame({ seed, onFinish }: GameViewProps) {
  const trials = useMemo(() => createTrials(seed), [seed]);
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<Phase>("wait");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [flash, setFlash] = useState<{ n: number; kind: Kind; pts: number; dir: Dir; trial: number } | null>(null);
  const answersRef = useRef<Answer[]>([]);
  const phaseRef = useRef<Phase>("wait");
  const iRef = useRef(0);
  const streak = useRef(0);
  const shownAt = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const flashN = useRef(0);
  const swipe = useRef<{ x: number; y: number; done: boolean } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const trial = trials[Math.min(i, TRIALS - 1)]!;

  const go = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  const resolveRef = useRef<(kind: Kind, dir: Dir) => void>(() => {});
  const schedule = useCallback(
    (n: number, extra = 0) => {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        go("show");
        requestAnimationFrame(() => {
          shownAt.current = performance.now();
        });
        shownAt.current = performance.now();
        timer.current = window.setTimeout(() => resolveRef.current("miss", trials[n]!.answer), trials[n]!.windowMs);
      }, trials[n]!.gapMs + extra);
    },
    [trials],
  );

  const resolve = useCallback(
    (kind: Kind, dir: Dir) => {
      const n = iRef.current;
      const a = scoreAnswer(kind, performance.now() - shownAt.current, streak.current);
      streak.current = kind === "hit" ? streak.current + 1 : 0;
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setFlash({ n: ++flashN.current, kind, pts: a.points, dir, trial: n });
      if (kind === "hit") sfx.hit(Math.min(5, streak.current - 1));
      else sfx.wrong();
      window.clearTimeout(timer.current);
      if (n + 1 >= TRIALS) {
        go("over");
        return;
      }
      go("wait");
      iRef.current = n + 1;
      setI(n + 1);
      if (trials[n + 1]!.ruleChange) window.setTimeout(() => sfx.levelUp(), 250);
      schedule(n + 1, kind === "hit" ? 0 : 350);
    },
    [schedule, trials],
  );
  resolveRef.current = resolve;

  useEffect(() => {
    scrollGameIntoView(rootRef.current);
    gameStart.current = performance.now();
    schedule(0, 600);
    return () => window.clearTimeout(timer.current);
  }, [schedule]);

  useEffect(() => {
    if (phase !== "over") return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const all = answersRef.current;
      onFinish({
        score: sumPoints(all),
        rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }, 1500);
    return () => window.clearTimeout(id);
  }, [phase, onFinish]);

  const press = useCallback(
    (dir: Dir) => {
      if (phaseRef.current !== "show") return;
      resolve(dir === trials[iRef.current]!.answer ? "hit" : "wrong", dir);
    },
    [resolve, trials],
  );

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const dir = KEYS[e.key];
      if (!dir || e.repeat) return;
      e.preventDefault();
      press(dir);
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [press]);

  const right = answers.filter((a) => a.kind === "hit").length;
  const st = streak.current;
  const showBanner = phase === "wait" && trial.ruleChange;
  const fl = flash && phase !== "show" ? flash : null;
  // While waiting, keep the last row on screen so the result reads on it.
  const shown = phase === "show" ? trial : fl ? trials[fl.trial]! : null;
  const glowRule = trial.rule === "glow";
  const tone = (isTarget: boolean): Tone => {
    if (!isTarget) return shown!.rule === "glow" ? "dim" : "pale";
    if (fl) return fl.kind === "hit" ? "good" : "bad";
    return shown!.rule === "glow" ? "gold" : "pale";
  };

  return (
    <div className={s.game} ref={rootRef}>
      <ArrowPaint />
      <GameHud
        round={Math.min(answers.length + 1, TRIALS)}
        rounds={TRIALS}
        label="Row"
        prompt={
          <span className={s.rule} data-glow={glowRule || undefined}>
            Follow the <b>{glowRule ? "GLOWING" : "MIDDLE"}</b> arrow
          </span>
        }
        score={sumPoints(answers)}
        timer={phase === "show" ? { key: `t${i}`, ms: trial.windowMs, tone: "accent" } : null}
      />
      <div className={s.play}>
        <div
          className={`${k.stage} ${s.arena}`}
          data-testid="arrows-arena"
          data-phase={phase}
          data-answer={phase === "show" ? trial.answer : undefined}
          data-rule={trial.rule}
          data-result={fl?.kind}
          onPointerDown={(e) => {
            swipe.current = { x: e.clientX, y: e.clientY, done: false };
          }}
          onPointerMove={(e) => {
            const sw = swipe.current;
            if (!sw || sw.done) return;
            const dx = e.clientX - sw.x;
            if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(e.clientY - sw.y)) {
              sw.done = true;
              press(dx < 0 ? "left" : "right");
            }
          }}
          onPointerUp={() => (swipe.current = null)}
          onPointerCancel={() => (swipe.current = null)}
        >
          <Sky />
          <span className={s.wind} aria-hidden />
          <span className={s.wind} data-back aria-hidden />
          {/* The spot the middle arrow stands on. The glowing one brings its own light. */}
          <span className={s.spot} data-on={!glowRule || undefined} aria-hidden />
          {fl?.kind === "hit" && phase !== "over" && <span className={s.gust} key={`g${fl.n}`} data-way={fl.dir} aria-hidden />}
          {shown && (
            <div className={s.row} key={`r${shown.index}`} data-fading={phase !== "show" || undefined}>
              {shown.arrows.map((d, n) => {
                const isTarget = n === shown.target;
                return (
                  <span
                    key={n}
                    className={s.arrow}
                    data-glow={(shown.rule === "glow" && isTarget) || undefined}
                    data-target={isTarget || undefined}
                    data-fly={fl && isTarget && fl.kind === "hit" ? d : undefined}
                    data-bad={fl && isTarget && fl.kind !== "hit" ? true : undefined}
                  >
                    <Arrow dir={d} tone={tone(isTarget)} />
                  </span>
                );
              })}
            </div>
          )}
          {phase === "wait" && !fl && !showBanner && <span className={s.ready}>Ready…</span>}
          {fl && phase !== "over" && (
            <div className={s.fx} key={`f${fl.n}`} aria-hidden>
              {fl.kind === "hit" ? <Sparks x={11 + trials[fl.trial]!.target * 19.5} y={50} color="#ffd34d" count={12} spread={86} /> : <span className={s.flash} />}
              <FloatText x={50} y={20} text={fl.kind === "hit" ? `+${fl.pts}` : fl.kind === "wrong" ? "wrong way" : "too slow"} tone={fl.kind === "hit" ? "gold" : "bad"} />
            </div>
          )}
          {st > 1 && phase !== "over" && !showBanner && (
            <span className={`${k.chip} ${s.streak}`} key={st}>
              <b>×{comboMultiplier(st).toFixed(1)}</b> {st} in a row
            </span>
          )}
          {showBanner && (
            <div className={s.banner} key={`b${i}`} data-glow={glowRule || undefined}>
              {glowRule ? "NEW RULE" : "HEADS UP"}
              <small>{glowRule ? "Follow the glowing arrow, not the middle" : "The neighbours start to lie"}</small>
            </div>
          )}
          {phase === "over" && (
            <div className={s.banner}>
              {right} / {TRIALS}
              <small>right</small>
            </div>
          )}
        </div>
        {(["left", "right"] as const).map((d) => (
          <button
            key={d}
            type="button"
            className={`${k.tile} ${s.pad}`}
            data-tone="hero"
            data-dir={d}
            aria-label={d === "left" ? "Left" : "Right"}
            onPointerDown={(e) => {
              e.preventDefault();
              press(d);
            }}
            disabled={phase === "over"}
          >
            <svg viewBox="-30 -25 60 50" aria-hidden>
              <path d="M-25,-6 H1 V-20 L25,0 L1,20 V6 H-25Z" transform={d === "left" ? "scale(-1 1)" : undefined} fill="#fff" stroke="#fff" strokeWidth="6" strokeLinejoin="round" />
            </svg>
            <span className={`${k.keycap} ${s.key}`}>{d === "left" ? "←" : "→"}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
