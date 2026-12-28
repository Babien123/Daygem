"use client";

import { type CSSProperties, type PointerEvent as ReactPointerEvent, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { centroid, clipHalf, idealCut, lineInBox, type Pt, split } from "./geometry";
import { type Answer, createRounds, cuts, MIN_LINE, type Round, ROUND_MS, ROUNDS, scoreCut } from "./logic";
import { Slab } from "./Things";
import s from "./Bisect.module.css";

type Phase = "cut" | "reveal";
type Line = { p: Pt; q: Pt };
type Drag = "draw" | "p" | "q" | null;
const HANDLE_HIT = 7;
/** The cut runs across the whole board, which on a computer is much wider than the shape. */
const FAR = [-160, 260] as const;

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

  useLayoutEffect(() => {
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
    // Anywhere on the board, so there is room beside the shape on a wide screen; a finger that slips off it stays at the edge.
    const box = svg.getBoundingClientRect();
    const pt = new DOMPoint(Math.max(box.left, Math.min(box.right, e.clientX)), Math.max(box.top, Math.min(box.bottom, e.clientY))).matrixTransform(m.inverse());
    return [pt.x, pt.y];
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
  const full = line && Math.hypot(line.q[0] - line.p[0], line.q[1] - line.p[1]) >= MIN_LINE ? lineInBox(line.p, line.q, ...FAR) : null;
  const said = verdict(last);

  return (
    <div className={s.game} ref={rootRef}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          !last ? (
            isHalf ? `Cut the ${round.name.toLowerCase()} in half` : `Cut a third off the ${round.name.toLowerCase()}`
          ) : last.points > 0 ? (
            <PointsLine points={last.points} parts={[`${last.accuracyPoints} accuracy`, `${last.speedPoints} speed`]} multiplier={last.multiplier} />
          ) : (
            <Miss>{last.share === null ? "Out of time" : last.share === 0 ? "Missed the shape" : "Way off"} · +0</Miss>
          )
        }
        score={score}
        timer={phase === "cut" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />

      <div className={k.duo}>
        <div className={`${k.stage} ${s.stage}`} data-tone={last ? said.tone : undefined}>
          <svg
            ref={svgRef}
            viewBox="6 5 88 90"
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
                <g key={`s${index}`} className={s.shape}>
                  <Slab poly={round.shape} round={round} id="bs" />
                </g>
                {!line && index === 0 && <Coach />}
                {full && (
                  <g className={s.cut} data-valid={valid}>
                    {[s.glow, s.beam, s.core].map((c) => (
                      <line key={c} x1={full[0][0]} y1={full[0][1]} x2={full[1][0]} y2={full[1][1]} className={c} />
                    ))}
                    {[line!.p, line!.q].map((h, i) => (
                      <g key={i} className={s.handle} transform={`translate(${h[0].toFixed(2)} ${h[1].toFixed(2)})`}>
                        <circle r={HANDLE_HIT} className={s.handleHit} />
                        <circle r={4.4} className={s.handleRing} />
                        <circle r={2.7} className={s.handleDot} />
                      </g>
                    ))}
                  </g>
                )}
              </>
            ) : last && line && last.share !== null && last.share > 0 ? (
              <Pieces round={round} line={line} off={last.err > 0.5} />
            ) : (
              <g className={s.uncut}>
                <Slab poly={round.shape} round={round} id="bs" />
              </g>
            )}
          </svg>
          {last && last.points > 0 && (
            <span className={s.verdict} data-tone={said.tone}>
              {said.word}
            </span>
          )}
        </div>

        <div className={s.side}>
          <Split answer={last} target={round.target} />
          {phase === "cut" ? (
            <>
              <p className={`${k.hint} ${s.hint}`} aria-live="polite">
                {!line ? (
                  streak >= 2 ? (
                    <b className={s.combo}>Combo × {comboMultiplier(streak).toFixed(1)}</b>
                  ) : index === 0 ? (
                    "Drag across the shape to draw your cut."
                  ) : isHalf ? (
                    "Two pieces, same area."
                  ) : (
                    "The smaller piece should be exactly a third."
                  )
                ) : valid ? (
                  "Drag the ends to adjust, or draw again."
                ) : (
                  "That line misses the shape."
                )}
              </p>
              <button type="button" className={k.next} onClick={submit} disabled={!valid}>
                Cut
              </button>
            </>
          ) : (
            <>
              <p className={`${k.hint} ${s.hint}`}>{explain(last)}</p>
              <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
                {index + 1 === ROUNDS ? "See results" : "Next"} <span aria-hidden>→</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

type Tone = "perfect" | "good" | "near" | "bad";
function verdict(a: Answer | undefined): { word: string; tone: Tone } {
  if (!a || !a.share) return { word: "", tone: "bad" };
  if (a.err <= 0.5) return { word: "Perfect", tone: "perfect" };
  if (a.err <= 2) return { word: "Very close", tone: "good" };
  if (a.err <= 5) return { word: "Not bad", tone: "near" };
  return { word: "Way off", tone: "bad" };
}
function explain(a: Answer | undefined): string {
  if (!a || a.share === null) return "No cut this time.";
  if (a.share === 0) return "The line has to go through the shape.";
  return a.err <= 0.5 ? "As good as it gets by eye." : `The striped part is ${pct(a.err)}% too much.`;
}

/** How the area is shared out: the goal while you aim, your two pieces once they have come apart. */
function Split({ answer, target }: { answer: Answer | undefined; target: number }) {
  const cut = answer?.share ? answer.share : null;
  const small = cut ?? target * 100;
  const goal = target === 0.5 ? "50 / 50" : `${pct(target * 100)} / ${pct(100 - target * 100)}`;
  return (
    <div className={s.split} data-cut={cut !== null || undefined} style={{ "--small": small / 100, "--goal": target } as CSSProperties}>
      <div className={s.bar} aria-hidden>
        <span className={s.barSmall} />
        <span className={s.barEdge} />
        <b className="num">{pct(small)}%</b>
        <b className="num">{pct(100 - small)}%</b>
        <span className={s.goal} />
      </div>
      <p className={s.facts}>
        {answer && (
          <span>
            Yours{" "}
            <b className="num" data-testid="bisect-split">
              {cut !== null ? `${pct(cut)} / ${pct(100 - cut)}` : "—"}
            </b>
          </span>
        )}
        <span>
          Goal <b className="num">{goal}</b>
        </span>
      </p>
    </div>
  );
}

/** Shows how it's done, once: a finger that draws a cut across the corner of the board. */
function Coach() {
  return (
    <g className={s.coach} aria-hidden>
      <line x1="16" y1="80" x2="84" y2="66" pathLength={1} />
      <circle r="4.2" cx="16" cy="80" />
    </g>
  );
}

const SPARKS = Array.from({ length: 18 }, (_, i) => ({ along: ((i * 37) % 100) / 100, out: (i % 2 ? 1 : -1) * (7 + ((i * 13) % 9)), size: 0.7 + ((i * 7) % 5) * 0.22 }));

/** The two pieces fall apart along the cut, each with its share. What one of them has too much of is striped. */
function Pieces({ round, line, off }: { round: Round; line: Line; off: boolean }) {
  const [apart, setApart] = useState(false);
  useEffect(() => {
    sfx.whoosh();
    const id = window.setTimeout(() => setApart(true), 90);
    return () => window.clearTimeout(id);
  }, []);
  const { left, right, leftShare } = split(round.shape, line.p, line.q);
  const len = Math.hypot(line.q[0] - line.p[0], line.q[1] - line.p[1]) || 1;
  const n: Pt = [-(line.q[1] - line.p[1]) / len, (line.q[0] - line.p[0]) / len];
  const gap = 3.4;
  const smallIsLeft = leftShare <= 0.5;
  // The perfect cut parallel to the player's: it leaves the target share on the small side.
  const wanted = smallIsLeft ? round.target : 1 - round.target;
  const ideal = idealCut(round.shape, line.p, line.q, wanted);
  const full = lineInBox(line.p, line.q, ...FAR)!;
  // Sparks fly from where the blade went through the shape itself.
  const on = [...left, ...right].filter((v) => Math.abs((v[0] - line.p[0]) * n[0] + (v[1] - line.p[1]) * n[1]) < 0.02).map((v) => (v[0] - line.p[0]) * n[1] - (v[1] - line.p[1]) * n[0]);
  const [t0, t1] = on.length ? [Math.min(...on), Math.max(...on)] : [0, len];
  // Two thin pieces have their middles so close that the numbers would run into each other: push those apart.
  const [cl, cr] = [centroid(left), centroid(right)];
  const [dx, dy] = [cl[0] - cr[0] + n[0] * gap * 2, cl[1] - cr[1] + n[1] * gap * 2];
  const crowded = Math.abs(dx) < 24 && Math.abs(dy) < 10;
  const sideways = Math.abs(n[0]) > 0.45;
  const push: Pt = !crowded ? [0, 0] : sideways ? [((24 - Math.abs(dx)) / 2) * Math.sign(n[0]), 0] : [0, ((10 - Math.abs(dy)) / 2) * Math.sign(n[1])];
  const piece = (poly: Pt[], sign: 1 | -1, share: number, small: boolean) => {
    const c = sign > 0 ? cl : cr;
    const tooMuch = off && share > (sign > 0 ? wanted : 1 - wanted);
    const extra = tooMuch ? clipHalf(poly, ideal[0], ideal[1], sign < 0) : [];
    const style: CSSProperties = {
      transform: apart ? `translate(${(n[0] * gap * sign).toFixed(2)}px, ${(n[1] * gap * sign).toFixed(2)}px) rotate(${2.2 * sign}deg)` : "none",
      transformOrigin: `${c[0].toFixed(1)}px ${c[1].toFixed(1)}px`,
    };
    return (
      <g className={s.piece} data-small={small} style={style}>
        <Slab poly={poly} round={round} id={sign > 0 ? "bs-l" : "bs-r"}>
          {extra.length > 2 && <polygon points={pts(extra)} className={s.extra} />}
        </Slab>
        <text x={c[0] + push[0] * sign} y={c[1] + push[1] * sign} className={s.share}>
          {pct(share * 100)}%
        </text>
      </g>
    );
  };
  return (
    <>
      <defs>
        <pattern id="bs-stripes" width="2.6" height="2.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="2.6" height="2.6" className={s.stripeA} />
          <rect width="1.3" height="2.6" className={s.stripeB} />
        </pattern>
      </defs>
      {piece(left, 1, leftShare, smallIsLeft)}
      {piece(right, -1, 1 - leftShare, !smallIsLeft)}
      <g className={s.slash} aria-hidden>
        <line x1={full[0][0]} y1={full[0][1]} x2={full[1][0]} y2={full[1][1]} />
      </g>
      <g className={s.sparks} aria-hidden>
        {SPARKS.map((p, i) => {
          const t = t0 + (t1 - t0) * p.along;
          return <circle key={i} cx={line.p[0] + n[1] * t} cy={line.p[1] - n[0] * t} r={p.size} style={{ "--x": `${(n[0] * p.out + n[1] * (p.along - 0.5) * 9).toFixed(1)}px`, "--y": `${(n[1] * p.out - n[0] * (p.along - 0.5) * 9 + 3).toFixed(1)}px` } as CSSProperties} />;
        })}
      </g>
    </>
  );
}
