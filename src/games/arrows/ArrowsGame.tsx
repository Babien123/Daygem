"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { ComboChip, FloatText } from "@/games/kit/ReactionFx";
import { comboMultiplier, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createTrials, type Dir, type Kind, scoreAnswer, TRIALS } from "./logic";
import s from "./Arrows.module.css";

type Phase = "wait" | "show" | "over";
const KEYS: Record<string, Dir> = { ArrowLeft: "left", ArrowRight: "right", a: "left", A: "left", d: "right", D: "right", f: "left", F: "left", j: "right", J: "right" };
const SWIPE_PX = 28;

function ArrowIcon({ dir }: { dir: Dir }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden style={{ transform: dir === "left" ? "scaleX(-1)" : undefined }}>
      <path d="M8 26 H34 V12 L58 32 L34 52 V38 H8 Z" />
    </svg>
  );
}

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
    (k: number, extra = 0) => {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        go("show");
        requestAnimationFrame(() => {
          shownAt.current = performance.now();
        });
        shownAt.current = performance.now();
        timer.current = window.setTimeout(() => resolveRef.current("miss", trials[k]!.answer), trials[k]!.windowMs);
      }, trials[k]!.gapMs + extra);
    },
    [trials],
  );

  const resolve = useCallback(
    (kind: Kind, dir: Dir) => {
      const k = iRef.current;
      const a = scoreAnswer(kind, performance.now() - shownAt.current, streak.current);
      streak.current = kind === "hit" ? streak.current + 1 : 0;
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setFlash({ n: ++flashN.current, kind, pts: a.points, dir, trial: k });
      if (kind === "hit") sfx.hit(Math.min(5, streak.current - 1));
      else sfx.wrong();
      window.clearTimeout(timer.current);
      if (k + 1 >= TRIALS) {
        go("over");
        return;
      }
      go("wait");
      iRef.current = k + 1;
      setI(k + 1);
      if (trials[k + 1]!.ruleChange) window.setTimeout(() => sfx.levelUp(), 250);
      schedule(k + 1, kind === "hit" ? 0 : 350);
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

  return (
    <div className={s.game} ref={rootRef}>
      <GameHud
        round={Math.min(answers.length + 1, TRIALS)}
        rounds={TRIALS}
        label="Row"
        prompt={<ComboChip streak={st} multiplier={comboMultiplier(st)} />}
        score={sumPoints(answers)}
        timer={phase === "show" ? { key: `t${i}`, ms: trial.windowMs, tone: "accent" } : null}
      />
      <div className={s.rule} data-glow={trial.rule === "glow" || undefined}>
        <span className={s.ruleDot} />
        {trial.rule === "glow" ? "Follow the GLOWING arrow" : "Follow the MIDDLE arrow"}
      </div>
      <div
        className={s.arena}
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
        {shown && (
          <div className={s.row} key={`r${shown.index}`} data-fading={phase !== "show" || undefined}>
            {shown.arrows.map((d, k) => {
              const isTarget = k === shown.target;
              return (
                <span
                  key={k}
                  className={s.arrow}
                  data-glow={(shown.rule === "glow" && isTarget) || undefined}
                  data-target={isTarget || undefined}
                  data-fly={fl && isTarget && fl.kind === "hit" ? d : undefined}
                  data-bad={fl && isTarget && fl.kind !== "hit" ? true : undefined}
                >
                  <ArrowIcon dir={d} />
                </span>
              );
            })}
          </div>
        )}
        {shown?.rule === "middle" && <span className={s.marker} aria-hidden />}
        {phase === "wait" && !fl && !showBanner && <span className={s.ready}>Ready…</span>}
        {fl && phase !== "over" && (
          <FloatText x={50} y={18} text={fl.kind === "hit" ? `+${fl.pts}` : fl.kind === "wrong" ? "wrong way" : "too slow"} tone={fl.kind === "hit" ? "good" : "bad"} key={`f${fl.n}`} />
        )}
        {showBanner && (
          <div className={s.banner} key={`b${i}`} data-glow={trial.rule === "glow" || undefined}>
            {trial.rule === "glow" ? "NEW RULE" : "HEADS UP"}
            <small>{trial.rule === "glow" ? "Follow the glowing arrow, not the middle" : "The neighbours start to lie"}</small>
          </div>
        )}
        {phase === "over" && (
          <div className={s.banner}>
            {right} / {TRIALS}
            <small>right</small>
          </div>
        )}
      </div>
      <div className={s.pads}>
        {(["left", "right"] as const).map((d) => (
          <button
            key={d}
            type="button"
            className={s.pad}
            data-dir={d}
            aria-label={d === "left" ? "Left" : "Right"}
            onPointerDown={(e) => {
              e.preventDefault();
              press(d);
            }}
            disabled={phase === "over"}
          >
            <ArrowIcon dir={d} />
            <span className={s.key}>{d === "left" ? "←" : "→"}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
