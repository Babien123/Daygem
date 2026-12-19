"use client";

import { type PointerEvent as ReactPointerEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { sumPoints } from "@/games/kit/scoring";
import type { Country } from "@/games/landmass/logic";
import { formatArea } from "@/games/landmass/logic";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, extentKm, type Round, ROUND_MS, ROUNDS, scoreScale, verdict } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./TrueScale.module.css";

type Phase = "size" | "reveal";
const STEPS = 1000;

export function TrueScaleGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("size");
  const phaseRef = useRef<Phase>("size");
  const round = rounds[index]!;
  const [scale, setScale] = useState(round.start);
  const scaleRef = useRef(round.start);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const drag = useRef<{ y: number; x: number; s: number } | null>(null);

  const set = (v: number) => {
    const c = Math.min(round.max, Math.max(round.min, v));
    scaleRef.current = c;
    setScale(c);
  };

  const lockIn = useCallback(() => {
    if (phaseRef.current !== "size") return;
    const a = scoreScale(scaleRef.current);
    answersRef.current = [...answersRef.current, a];
    setAnswers(answersRef.current);
    if (a.quality >= 0.6) sfx.correct(Math.round((a.quality - 0.6) * 12));
    else if (a.quality > 0) sfx.near();
    else sfx.wrong();
    phaseRef.current = "reveal";
    setPhase("reveal");
  }, []);

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    phaseRef.current = "size";
    setPhase("size");
    scaleRef.current = round.start;
    setScale(round.start);
    const id = window.setTimeout(lockIn, ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index, round, lockIn]);

  const next = useCallback(() => {
    if (phaseRef.current !== "reveal") return;
    if (index + 1 < ROUNDS) setIndex(index + 1);
    else if (!finished.current) {
      finished.current = true;
      const all = answersRef.current;
      onFinish({
        score: sumPoints(all),
        rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }
  }, [index, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        e.preventDefault();
        if (phaseRef.current === "size") lockIn();
        else next();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lockIn, next]);

  // Log slider position ↔ scale
  const lo = Math.log(round.min);
  const hi = Math.log(round.max);
  const toPos = (v: number) => Math.round(((Math.log(v) - lo) / (hi - lo)) * STEPS);
  const fromPos = (p: number) => Math.exp(lo + (p / STEPS) * (hi - lo));

  // Drag on the shape: up or right grows it.
  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (phaseRef.current !== "size") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { y: e.clientY, x: e.clientX, s: scaleRef.current };
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const delta = (d.y - e.clientY + (e.clientX - d.x)) / 220;
    set(d.s * Math.exp(delta));
  };
  const onUp = () => {
    drag.current = null;
  };

  const last = phase === "reveal" ? answers[answers.length - 1] : undefined;
  // Both panels share one km scale, wide enough for the target at its largest.
  const E = Math.max(extentKm(round.ref), extentKm(round.target) * round.max) * 1.04;

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={phase === "size" ? `Make ${round.target.name} the right size` : last && verdict(last.err)}
        score={sumPoints(answers)}
        timer={phase === "size" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />

      <div className={s.panels} key={`p${index}`}>
        <figure className={s.panel}>
          <svg viewBox={`${-E} ${-E} ${E * 2} ${E * 2}`} className={s.svg} aria-hidden>
            <Shape c={round.ref} scale={1} cls={s.ref} />
          </svg>
          <figcaption className={s.cap}>
            <span>{round.ref.name}</span>
            <span className={s.capSub}>{phase === "reveal" ? formatArea(round.ref.area) : "true scale"}</span>
          </figcaption>
        </figure>

        <figure
          className={s.panel}
          data-active={phase === "size"}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          aria-label={`Resize ${round.target.name}`}
        >
          <svg viewBox={`${-E} ${-E} ${E * 2} ${E * 2}`} className={s.svg} aria-hidden>
            <Shape c={round.target} scale={scale} cls={s.guess} />
            {phase === "reveal" && <Shape c={round.target} scale={1} cls={s.truth} />}
          </svg>
          <figcaption className={s.cap}>
            <span className={s.accent}>{round.target.name}</span>
            <span className={s.capSub}>{phase === "reveal" ? formatArea(round.target.area) : "drag to resize"}</span>
          </figcaption>
          {phase === "size" && <span className={s.grip} aria-hidden>⤡</span>}
        </figure>
      </div>

      {phase === "size" ? (
        <div className={s.controls}>
          <input
            type="range"
            min={0}
            max={STEPS}
            value={toPos(scale)}
            onChange={(e) => set(fromPos(Number(e.target.value)))}
            className={s.range}
            aria-label={`Size of ${round.target.name}`}
          />
          <div className={s.ends} aria-hidden>
            <span>smaller</span>
            <span>bigger</span>
          </div>
          <button type="button" className={s.go} onClick={lockIn}>
            Lock in
          </button>
        </div>
      ) : (
        last && <Result round={round} answer={last} onNext={next} isLast={index + 1 === ROUNDS} />
      )}
    </div>
  );
}

function Shape({ c, scale, cls }: { c: Country; scale: number; cls?: string }) {
  return (
    <g className={cls} style={{ transform: `scale(${scale})` }}>
      <path d={c.d} transform={`scale(${c.unit})`} vectorEffect="non-scaling-stroke" />
    </g>
  );
}

function Result({ round, answer, onNext, isLast }: { round: Round; answer: Answer; onNext: () => void; isLast: boolean }) {
  const good = Math.abs(answer.err) <= 0.1;
  return (
    <div className={s.result}>
      <div className={s.banner} data-good={good}>
        <span className={s.bannerBig}>{verdict(answer.err)}</span>
        <span className={s.bannerSub}>
          The dashed outline is {round.target.name}&apos;s real size. It is {fmtRatio(round.target.area / round.ref.area)} {round.ref.name}.
        </span>
      </div>
      <div className={s.resultRow}>
        <span className={s.points}>{answer.points > 0 ? `+${answer.points}` : "+0"}</span>
        <button type="button" className={s.next} onClick={onNext} ref={focusNoScroll}>
          {isLast ? "See results" : "Next"} <span aria-hidden>→</span>
        </button>
      </div>
    </div>
  );
}

function fmtRatio(r: number): string {
  if (r >= 1.1) return `${r.toFixed(r >= 3 ? 1 : 2)}× the size of`;
  if (r <= 0.9) return `${Math.round(r * 100)}% the size of`;
  return "about the same size as";
}
