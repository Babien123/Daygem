"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createPuzzles, type FoldStep, N, type Puzzle, type Region, ROUND_MS, ROUNDS, scoreAnswer } from "./logic";
import s from "./Fold.module.css";

type Phase = "ask" | "reveal";
const STEP_MS = 1100;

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

  useEffect(() => {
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
            <span className={s.bad}><MissSound />{a?.picked == null ? "Time's up" : "Not quite"}</span>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS + animMs } : null}
      />

      <div className={s.strip} key={`s${index}`} aria-label="How the paper is folded and punched">
        {p.folds.map((f, i) => (
          <FoldFrame key={i} step={f} delay={i * STEP_MS} n={i + 1} />
        ))}
        <PunchFrame puzzle={p} delay={p.folds.length * STEP_MS} n={p.folds.length + 1} />
      </div>

      <div className={s.optionsHead}>{phase === "ask" ? "Which sheet is it, unfolded?" : a?.correct ? "Right. Every fold mirrors the hole." : "The green one is right: each fold mirrors the hole across the crease."}</div>
      <div className={s.options} key={`o${index}`}>
        {p.options.map((holes, i) => {
          const state = phase === "ask" ? "idle" : i === p.correct ? "answer" : i === a?.picked ? "picked" : "dim";
          return (
            <button key={i} type="button" className={s.opt} data-state={state} onClick={() => pick(i)} disabled={phase !== "ask"} aria-label={`Option ${i + 1}`} style={{ animationDelay: `${animMs - 300 + i * 70}ms` }}>
              <Sheet holes={holes} folds={p.folds} />
              <span className={s.key}>{i + 1}</span>
            </button>
          );
        })}
      </div>
      {phase === "reveal" && (
        <button type="button" className={s.next} onClick={next} ref={focusNoScroll}>
          {index + 1 < ROUNDS ? "Next" : "See results"} →
        </button>
      )}
    </div>
  );
}

function FoldFrame({ step, delay, n }: { step: FoldStep; delay: number; n: number }) {
  const stay = step.after;
  return (
    <div className={s.frame} style={{ animationDelay: `${delay}ms` }}>
      <span className={s.stepNo}>{n}</span>
      <div className={s.sheetArea}>
        <div className={s.ghost} style={pct({ x: 0, y: 0, w: N, h: N })} />
        <div className={s.paper} style={pct(stay)} />
        <div className={s.flap} style={{ ...pct(step.flap), transformOrigin: ORIGIN[step.dir], animationDelay: `${delay + 350}ms`, ["--flip" as string]: FLIP[step.dir] }}>
          <span className={s.flapFront} />
          <span className={s.flapBack} />
        </div>
        <div
          className={s.crease}
          data-axis={step.dir === "left" || step.dir === "right" ? "v" : "h"}
          style={step.dir === "left" || step.dir === "right" ? { left: `${(step.axis / N) * 100}%`, top: `${(step.before.y / N) * 100}%`, height: `${(step.before.h / N) * 100}%` } : { top: `${(step.axis / N) * 100}%`, left: `${(step.before.x / N) * 100}%`, width: `${(step.before.w / N) * 100}%` }}
        />
      </div>
    </div>
  );
}

function PunchFrame({ puzzle, delay, n }: { puzzle: Puzzle; delay: number; n: number }) {
  const region = puzzle.folds[puzzle.folds.length - 1]!.after;
  return (
    <div className={s.frame} style={{ animationDelay: `${delay}ms` }}>
      <span className={s.stepNo}>{n}</span>
      <div className={s.sheetArea}>
        <div className={s.ghost} style={pct({ x: 0, y: 0, w: N, h: N })} />
        <div className={`${s.paper} ${s.thick}`} style={pct(region)} />
        {puzzle.punched.map((c) => (
          <span key={c} className={s.punch} style={{ left: `${((c % N) + 0.5) * (100 / N)}%`, top: `${(Math.floor(c / N) + 0.5) * (100 / N)}%`, animationDelay: `${delay + 300}ms` }} />
        ))}
      </div>
    </div>
  );
}

function Sheet({ holes, folds }: { holes: number[]; folds: FoldStep[] }) {
  return (
    <svg viewBox={`0 0 ${N} ${N}`} className={s.sheet} aria-hidden>
      <rect x="0.04" y="0.04" width={N - 0.08} height={N - 0.08} rx="0.12" className={s.sheetPaper} />
      {folds.map((f, i) =>
        f.dir === "left" || f.dir === "right" ? (
          <line key={i} x1={f.axis} x2={f.axis} y1={f.before.y} y2={f.before.y + f.before.h} className={s.sheetCrease} />
        ) : (
          <line key={i} y1={f.axis} y2={f.axis} x1={f.before.x} x2={f.before.x + f.before.w} className={s.sheetCrease} />
        ),
      )}
      {holes.map((c) => (
        <circle key={c} cx={(c % N) + 0.5} cy={Math.floor(c / N) + 0.5} r="0.26" className={s.sheetHole} />
      ))}
    </svg>
  );
}
