"use client";

import { Spark } from "@/games/kit/Juice";

import { type PointerEvent as ReactPointerEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { centroid, idealCut, lineInBox, type Pt, split } from "./geometry";
import { type Answer, createRounds, cuts, MIN_LINE, type Round, ROUND_MS, ROUNDS, scoreCut } from "./logic";
import s from "./Bisect.module.css";

type Phase = "cut" | "reveal";
type Line = { p: Pt; q: Pt };
type Drag = "draw" | "p" | "q" | null;
const HANDLE_HIT = 7;

const pts = (poly: readonly Pt[]) => poly.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ");
const pct = (share: number) => (Math.abs(share - Math.round(share)) < 0.05 ? Math.round(share).toFixed(0) : share.toFixed(1));

export function BisectGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("cut");
  const [line, setLine] = useState<Line | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const phaseRef = useRef<Phase>("cut");
  const lineRef = useRef<Line | null>(null);
  const drag = useRef<Drag>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const roundStart = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);

  const round = rounds[index]!;
  const setBoth = (l: Line | null) => {
    lineRef.current = l;
    setLine(l);
  };

  const submit = useCallback(() => {
    if (phaseRef.current !== "cut") return;
    const l = lineRef.current;
    const answer = scoreCut(round, l ? [l.p, l.q] : null, performance.now() - roundStart.current, streakOf(answersRef.current, (a) => a.close));
    answersRef.current = [...answersRef.current, answer];
    setAnswers(answersRef.current);
    drag.current = null;
    phaseRef.current = "reveal";
    setPhase("reveal");
  }, [round]);

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    roundStart.current = performance.now();
    phaseRef.current = "cut";
    setPhase("cut");
    lineRef.current = null;
    setLine(null);
    // The result panel can leave the page scrolled down; bring the whole board back into view.
    if (index > 0) scrollGameIntoView(rootRef.current);
    const id = window.setTimeout(submit, ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index, submit]);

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
      if (e.key !== "Enter") return;
      e.preventDefault();
      if (phaseRef.current === "cut") {
        const l = lineRef.current;
        if (l && cuts(round.shape, l.p, l.q)) submit();
      } else next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [round, submit, next]);

  const toBoard = (e: ReactPointerEvent): Pt | null => {
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return null;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return [Math.max(0, Math.min(100, pt.x)), Math.max(0, Math.min(100, pt.y))];
  };

  const onDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (phaseRef.current !== "cut") return;
    const pt = toBoard(e);
    if (!pt) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const l = lineRef.current;
    const near = (h: Pt) => Math.hypot(h[0] - pt[0], h[1] - pt[1]) < HANDLE_HIT;
    if (l && near(l.q)) drag.current = "q";
    else if (l && near(l.p)) drag.current = "p";
    else {
      drag.current = "draw";
      setBoth({ p: pt, q: pt });
    }
  };
  const onMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const mode = drag.current;
    const l = lineRef.current;
    if (!mode || !l) return;
    const pt = toBoard(e);
    if (!pt) return;
    setBoth(mode === "p" ? { p: pt, q: l.q } : { p: l.p, q: pt });
  };
  const onUp = () => {
    drag.current = null;
    const l = lineRef.current;
    if (l && Math.hypot(l.q[0] - l.p[0], l.q[1] - l.p[1]) < MIN_LINE) setBoth(null);
  };

  const score = sumPoints(answers);
  const last = phase === "reveal" ? answers[answers.length - 1] : undefined;
  const streak = streakOf(answers, (a) => a.close);
  const isHalf = round.target === 0.5;
  const valid = !!line && cuts(round.shape, line.p, line.q);
  const full = line && Math.hypot(line.q[0] - line.p[0], line.q[1] - line.p[1]) >= MIN_LINE ? lineInBox(line.p, line.q) : null;

  return (
    <div className={s.game} ref={rootRef}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={phase === "cut" ? (isHalf ? `Cut the ${round.name.toLowerCase()} in half` : `Cut a third off the ${round.name.toLowerCase()}`) : verdict(last)}
        score={score}
        timer={phase === "cut" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />

      <div className={s.boardWrap}>
        {last && last.quality >= 0.85 && <Spark key={`sp${index}`} tone={last.quality >= 0.97 ? "great" : "good"} sparks={16} spread={110} />}
        <svg
          ref={svgRef}
          viewBox="0 0 100 100"
          className={s.board}
          data-phase={phase}
          role="img"
          aria-label={`Shape to cut: ${round.name}`}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          {phase === "cut" ? (
            <>
              <polygon key={`s${index}`} points={pts(round.shape)} className={s.shape} />
              {full && (
                <>
                  <line x1={full[0][0]} y1={full[0][1]} x2={full[1][0]} y2={full[1][1]} className={s.cutLine} data-valid={valid} />
                  {[line!.p, line!.q].map((h, i) => (
                    <g key={i} className={s.handle}>
                      <circle cx={h[0]} cy={h[1]} r={HANDLE_HIT} className={s.handleHit} />
                      <circle cx={h[0]} cy={h[1]} r={1.9} className={s.handleDot} />
                    </g>
                  ))}
                </>
              )}
            </>
          ) : (
            last && line && last.share !== null && last.share > 0 ? <Pieces round={round} line={line} /> : <polygon points={pts(round.shape)} className={s.shape} data-dim />
          )}
        </svg>
        {phase === "cut" && !line && (
          <div className={s.coach} aria-hidden>
            <span>Drag across the shape to draw your cut</span>
          </div>
        )}
      </div>

      <div className={s.bar}>
        {phase === "cut" ? (
          <>
            <span className={s.hint} aria-live="polite">
              {!line ? (
                streak >= 2 ? <span className={s.combo}>Combo × {comboMultiplier(streak).toFixed(1)}</span> : isHalf ? "Two pieces, same area." : "The smaller piece should be exactly a third."
              ) : valid ? (
                "Drag the ends to adjust, or draw again."
              ) : (
                "That line misses the shape."
              )}
            </span>
            <button type="button" className={s.go} onClick={submit} disabled={!valid}>
              Cut
            </button>
          </>
        ) : (
          last && <Result answer={last} round={round} onNext={next} isLast={index + 1 === ROUNDS} />
        )}
      </div>
    </div>
  );
}

function verdict(a: Answer | undefined) {
  if (!a || a.share === null) return "Out of time";
  if (a.share === 0) return "Missed the shape";
  if (a.err <= 0.5) return "Perfect";
  if (a.err <= 2) return "Very close";
  if (a.err <= 5) return "Not bad";
  return "Way off";
}

/** The two pieces slide apart along the cut, labelled with their share. The perfect cut shows faintly. */
function Pieces({ round, line }: { round: Round; line: Line }) {
  const [apart, setApart] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setApart(true), 60);
    return () => window.clearTimeout(id);
  }, []);
  const { left, right, leftShare } = split(round.shape, line.p, line.q);
  const len = Math.hypot(line.q[0] - line.p[0], line.q[1] - line.p[1]) || 1;
  const n: Pt = [-(line.q[1] - line.p[1]) / len, (line.q[0] - line.p[0]) / len];
  const gap = 2.6;
  const smallIsLeft = leftShare <= 0.5;
  // Ideal cut parallel to the player's, leaving the target share on the small side.
  const ideal = idealCut(round.shape, line.p, line.q, smallIsLeft ? round.target : 1 - round.target);
  const idealFull = lineInBox(ideal[0], ideal[1]);
  const piece = (poly: Pt[], sign: 1 | -1, share: number, small: boolean) => {
    const c = centroid(poly);
    const t = apart ? `translate(${n[0] * gap * sign}px, ${n[1] * gap * sign}px)` : "translate(0px, 0px)";
    return (
      <g className={s.piece} data-small={small} style={{ transform: t }}>
        <polygon points={pts(poly)} />
        <text x={c[0]} y={c[1]} className={s.share} textAnchor="middle" dominantBaseline="central">
          {pct(share * 100)}%
        </text>
      </g>
    );
  };
  return (
    <>
      {piece(left, 1, leftShare, smallIsLeft)}
      {piece(right, -1, 1 - leftShare, !smallIsLeft)}
      {idealFull && (
        <line x1={idealFull[0][0]} y1={idealFull[0][1]} x2={idealFull[1][0]} y2={idealFull[1][1]} className={s.ideal} />
      )}
    </>
  );
}

function Result({ answer, round, onNext, isLast }: { answer: Answer; round: Round; onNext: () => void; isLast: boolean }) {
  const target = round.target * 100;
  const nextRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    nextRef.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div className={s.result}>
      <div className={s.facts}>
        <div>
          <span className="eyebrow">Your pieces</span>
          <span className={`${s.fact} num`} data-testid="bisect-split">
            {answer.share ? `${pct(answer.share)} / ${pct(100 - answer.share)}` : "—"}
          </span>
        </div>
        <div>
          <span className="eyebrow">Target</span>
          <span className={`${s.fact} num`}>{round.target === 0.5 ? "50 / 50" : `${pct(target)} / ${pct(100 - target)}`}</span>
        </div>
      </div>
      <div className={s.resultRow}>
        <PointsLine
          points={answer.points}
          parts={[`${answer.accuracyPoints} accuracy`, `${answer.speedPoints} speed`]}
          multiplier={answer.multiplier}
          missText={answer.share === null ? "+0 · no cut" : "+0"}
        />
        <button type="button" className={s.next} onClick={onNext} ref={nextRef}>
          {isLast ? "See results" : "Next"} <span aria-hidden>→</span>
        </button>
      </div>
    </div>
  );
}
