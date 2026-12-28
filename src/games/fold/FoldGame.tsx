"use client";

import { type CSSProperties, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createPuzzles, type FoldStep, N, type Puzzle, type Region, ROUND_MS, ROUNDS, scoreAnswer, unfold } from "./logic";
import s from "./Fold.module.css";

type Phase = "ask" | "reveal";
const STEP_MS = 1100;
/** One fold opening again, when the answer is out. */
const OPEN_MS = 620;

const pct = (r: Region) => ({ left: `${(r.x / N) * 100}%`, top: `${(r.y / N) * 100}%`, width: `${(r.w / N) * 100}%`, height: `${(r.h / N) * 100}%` });
const ORIGIN: Record<FoldStep["dir"], string> = { left: "right center", right: "left center", up: "center top", down: "center bottom" };
const FLIP: Record<FoldStep["dir"], string> = { left: "rotateY(180deg)", right: "rotateY(-180deg)", up: "rotateX(180deg)", down: "rotateX(-180deg)" };

export function FoldGame({ seed, onFinish }: GameViewProps) {
  const puzzles = useMemo(() => createPuzzles(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ask");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const p = puzzles[index]!;
  const animMs = (p.folds.length + 1) * STEP_MS;

  const pick = useCallback(
    (i: number | null) => {
      if (phase !== "ask") return;
      const streak = streakOf(answersRef.current, (a) => a.correct);
      // The clock for the speed bonus starts once the folding animation has played.
      const a = scoreAnswer(p, i, Math.max(0, performance.now() - askedAt.current - animMs), streak);
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase("reveal");
    },
    [phase, p, animMs],
  );
  // The round timer is set when the round starts; it must call the latest pick, not the one from that
  // render (whose phase is still the previous round's "reveal", so the timeout would silently do nothing).
  const pickRef = useRef(pick);
  pickRef.current = pick;

  useLayoutEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    askedAt.current = performance.now();
    setPhase("ask");
    const id = window.setTimeout(() => pickRef.current(null), ROUND_MS + (puzzles[index]!.folds.length + 1) * STEP_MS);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) setIndex(index + 1);
    else if (!finished.current) {
      finished.current = true;
      const all = answersRef.current;
      onFinish({ perfect: all.every((a) => a.correct),
        score: sumPoints(all),
        rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }
  }, [index, onFinish]);

  const a = phase === "reveal" ? answers[index] : undefined;

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "ask" ? (
            "Unfold it in your head"
          ) : a?.correct ? (
            <PointsLine points={a.points} parts={["100 right", `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <Miss>{a?.picked == null ? "Time's up" : "Not quite"}</Miss>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS + animMs } : null}
      />

      <div className={k.duo}>
        <div className={`${k.stage} ${s.stage}`} data-tone={a ? (a.correct ? "right" : "wrong") : undefined} aria-label="How the paper is folded and punched">
          <div className={s.table} key={`s${index}`}>
            <Paper puzzle={p} open={phase === "reveal"} />
            <div className={s.steps}>
              {p.folds.map((f, i) => (
                <FoldThumb key={i} step={f} n={i + 1} delay={i * STEP_MS} />
              ))}
              <PunchThumb puzzle={p} n={p.folds.length + 1} delay={p.folds.length * STEP_MS} />
            </div>
          </div>
        </div>

        <div>
          <div className={s.options} key={`o${index}`}>
            {p.options.map((holes, i) => {
              const state = phase === "ask" ? "idle" : i === p.correct ? "answer" : i === a?.picked ? "picked" : "dim";
              return (
                <button key={i} type="button" className={`${k.option} ${s.opt}`} data-state={state} onClick={() => pick(i)} disabled={phase !== "ask"} aria-label={`Option ${i + 1}`} style={{ "--late": `${animMs - 300 + i * 70}ms` } as CSSProperties}>
                  <Sheet holes={holes} folds={p.folds} />
                  <span className={`${k.keycap} ${s.key}`}>{i + 1}</span>
                </button>
              );
            })}
          </div>
          <div className={s.foot}>
            <p className={k.hint}>{phase === "ask" ? "Which sheet is it, unfolded?" : a?.correct ? "Right. Every fold mirrors the hole." : "The green one is right: each fold mirrors the hole."}</p>
            {phase === "reveal" && (
              <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
                {index + 1 < ROUNDS ? "Next" : "See results"} →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** One side of a piece of the paper, with its holes. `back` is the coloured side, its picture mirrored since it is seen from behind. */
function Face({ region, holes = [], back, mirror, className }: { region: Region; holes?: number[]; back?: boolean; mirror?: "x" | "y"; className?: string }) {
  return (
    <svg viewBox={`0 0 ${region.w} ${region.h}`} className={`${s.face} ${className ?? ""}`} data-back={back || undefined} aria-hidden>
      <rect width={region.w} height={region.h} rx="0.1" className={s.sheetPaper} />
      <path d={`M0 ${region.h}L${region.w} 0V${region.h}Z`} className={s.shade} />
      {holes.map((c) => {
        const x = (c % N) + 0.5 - region.x;
        const y = Math.floor(c / N) + 0.5 - region.y;
        return <Hole key={c} x={mirror === "x" ? region.w - x : x} y={mirror === "y" ? region.h - y : y} />;
      })}
    </svg>
  );
}

/** A hole, with light shining through it. */
function Hole({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="0.29" className={s.holeEdge} />
      <circle r="0.245" cy="0.035" className={s.sheetHole} />
    </g>
  );
}

const within = (r: Region) => (c: number) => c % N >= r.x && c % N < r.x + r.w && Math.floor(c / N) >= r.y && Math.floor(c / N) < r.y + r.h;
const WHOLE: Region = { x: 0, y: 0, w: N, h: N };

/**
 * The sheet on the table. It folds itself step by step and is punched; when the answer is out it opens
 * again the same way, and each fold leaves the holes on both sides of its crease.
 */
function Paper({ puzzle, open }: { puzzle: Puzzle; open: boolean }) {
  const last = puzzle.folds.length;
  // The fold being made (or opened), `last` when it is folded and punched, -1 when it lies open again.
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (open) setStep((at) => Math.min(at, last - 1));
  }, [open, last]);
  useEffect(() => {
    const done = open ? step < 0 : step === last;
    if (!open && step === last) sfx.tap();
    else if (!done) sfx.flip();
    if (done) return;
    const id = window.setTimeout(() => setStep(step + (open ? -1 : 1)), open ? OPEN_MS : STEP_MS);
    return () => window.clearTimeout(id);
  }, [step, open, last]);

  if (step < 0 || (!open && step === last)) {
    const region = step < 0 ? WHOLE : puzzle.folds[last - 1]!.after;
    const holes = step < 0 ? puzzle.answer : puzzle.punched;
    return (
      <div className={s.sheetArea} key={step}>
        <div className={s.ghost} />
        <div className={s.paper} data-layers={step < 0 ? 1 : 2 ** last} style={pct(region)}>
          <Face region={region} holes={step < 0 ? holes : []} back={step >= 0} />
          {step >= 0 && holes.map((c) => <Punched key={c} c={c} region={region} />)}
        </div>
      </div>
    );
  }
  const f = puzzle.folds[Math.min(step, last - 1)]!;
  const at = Math.min(step, last - 1);
  const holes = open ? unfold(puzzle.punched, puzzle.folds.slice(at)) : [];
  const flapHoles = holes.filter(within(f.flap));
  // After the first fold you look at the back of the paper.
  const seen = at > 0;
  const side = f.dir === "left" || f.dir === "right" ? "x" : "y";
  return (
    <div className={s.sheetArea} key={`${open}${at}`} data-open={open || undefined}>
      <div className={s.ghost} />
      <div className={s.paper} data-layers={2 ** at} style={pct(f.after)}>
        <Face region={f.after} holes={holes.filter(within(f.after))} back={seen} />
      </div>
      <div className={s.flap} style={{ ...pct(f.flap), transformOrigin: ORIGIN[f.dir], "--flip": FLIP[f.dir] } as CSSProperties}>
        <Face region={f.flap} holes={flapHoles} back={seen} className={s.flapFront} />
        <Face region={f.flap} holes={flapHoles} back mirror={side} className={side === "x" ? s.flapBackY : s.flapBackX} />
      </div>
      {!open && <Crease f={f} />}
    </div>
  );
}

/** The hole being punched: a ring closes in, and the little round piece falls away. */
function Punched({ c, region }: { c: number; region: Region }) {
  const x = (c % N) + 0.5 - region.x;
  const y = Math.floor(c / N) + 0.5 - region.y;
  return (
    <svg viewBox={`0 0 ${region.w} ${region.h}`} className={s.face} aria-hidden>
      <g transform={`translate(${x} ${y})`}>
        <g className={s.punch}>
          <circle r="0.29" className={s.holeEdge} />
          <circle r="0.245" cy="0.035" className={s.sheetHole} />
        </g>
        <circle r="0.42" className={s.ring} />
        <circle r="0.27" className={s.crumb} />
      </g>
    </svg>
  );
}

function Crease({ f }: { f: FoldStep }) {
  const upright = f.dir === "left" || f.dir === "right";
  return (
    <svg viewBox={`0 0 ${N} ${N}`} className={s.crease} aria-hidden>
      {upright ? <line x1={f.axis} x2={f.axis} y1={f.before.y - 0.12} y2={f.before.y + f.before.h + 0.12} /> : <line y1={f.axis} y2={f.axis} x1={f.before.x - 0.12} x2={f.before.x + f.before.w + 0.12} />}
    </svg>
  );
}

/** The step in small, to look back at: which half goes over, and which way. */
function FoldThumb({ step: f, n, delay }: { step: FoldStep; n: number; delay: number }) {
  const upright = f.dir === "left" || f.dir === "right";
  const [cx, cy] = [f.flap.x + f.flap.w / 2, f.flap.y + f.flap.h / 2];
  const [tx, ty] = [f.after.x + f.after.w / 2, f.after.y + f.after.h / 2];
  const turn = { left: 0, right: 180, up: -90, down: 90 }[f.dir];
  return (
    <div className={s.thumb} style={{ animationDelay: `${delay}ms` }} data-flip={upright ? "x" : "y"}>
      <svg viewBox="-0.35 -0.35 4.7 4.7" aria-hidden>
        <rect width={N} height={N} rx="0.2" className={s.thumbGhost} />
        <rect x={f.after.x} y={f.after.y} width={f.after.w} height={f.after.h} rx="0.12" className={s.sheetPaper} data-back={n > 1 || undefined} />
        <rect x={f.flap.x} y={f.flap.y} width={f.flap.w} height={f.flap.h} rx="0.12" className={s.thumbFlap} />
        <g transform={`translate(${(cx + tx) / 2} ${(cy + ty) / 2}) rotate(${turn}) scale(${Math.min(1, Math.max(f.flap.w, f.flap.h) / 2.6)})`} className={s.thumbArrow}>
          <path d="M-0.95 0H0.6M0.1 -0.62L0.82 0L0.1 0.62" />
        </g>
      </svg>
      <span>{n}</span>
    </div>
  );
}

function PunchThumb({ puzzle, delay, n }: { puzzle: Puzzle; delay: number; n: number }) {
  const r = puzzle.folds[puzzle.folds.length - 1]!.after;
  return (
    <div className={s.thumb} style={{ animationDelay: `${delay}ms` }}>
      <svg viewBox="-0.35 -0.35 4.7 4.7" aria-hidden>
        <rect width={N} height={N} rx="0.2" className={s.thumbGhost} />
        <rect x={r.x} y={r.y} width={r.w} height={r.h} rx="0.12" className={s.sheetPaper} data-back />
        {puzzle.punched.map((c) => (
          <Hole key={c} x={(c % N) + 0.5} y={Math.floor(c / N) + 0.5} />
        ))}
      </svg>
      <span>{n}</span>
    </div>
  );
}

function Sheet({ holes, folds }: { holes: number[]; folds: FoldStep[] }) {
  return (
    <svg viewBox={`0 0 ${N} ${N}`} className={s.sheet} aria-hidden>
      <rect x="0" y="0.1" width={N} height={N} rx="0.2" className={s.sheetUnder} />
      <rect width={N} height={N} rx="0.2" className={s.sheetPaper} />
      {folds.map((f, i) =>
        f.dir === "left" || f.dir === "right" ? (
          <line key={i} x1={f.axis} x2={f.axis} y1={f.before.y + 0.1} y2={f.before.y + f.before.h - 0.1} className={s.sheetCrease} />
        ) : (
          <line key={i} y1={f.axis} y2={f.axis} x1={f.before.x + 0.1} x2={f.before.x + f.before.w - 0.1} className={s.sheetCrease} />
        ),
      )}
      {holes.map((c) => (
        <Hole key={c} x={(c % N) + 0.5} y={Math.floor(c / N) + 0.5} />
      ))}
    </svg>
  );
}
