"use client";

import { type CSSProperties, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AnswerMap } from "@/games/kit/AnswerMap";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import m from "@/games/kit/MapBoard.module.css";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import { Slab, SlabView } from "@/games/kit/Slab";
import k from "@/games/kit/Stage.module.css";
import { useSize } from "@/games/kit/useSize";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, type Country, createRounds, formatArea, formatGap, type Round, ROUND_MS, ROUNDS, scoreAnswer } from "./logic";
import s from "./Landmass.module.css";

type Phase = "guess" | "verdict" | "reveal";
/** How long the right/wrong flash stays on the cards before the true-scale reveal. */
const VERDICT_MS = 950;
/** The two on the cover: an orange one and a blue-green one. */
const HUE = { a: "orange", b: "teal" } as const;

export function LandmassGame({ seed, theme, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed, theme), [seed, theme]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("guess");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [picked, setPicked] = useState<0 | 1 | null>(null);
  const answersRef = useRef<Answer[]>([]);
  const phaseRef = useRef<Phase>("guess");
  const roundStart = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);

  const round = rounds[index]!;

  const choose = useCallback(
    (pick: 0 | 1 | null) => {
      if (phaseRef.current !== "guess") return;
      const answer = scoreAnswer(round, pick, performance.now() - roundStart.current, streakOf(answersRef.current, (a) => a.correct));
      answersRef.current = [...answersRef.current, answer];
      setAnswers(answersRef.current);
      phaseRef.current = "verdict";
      setPhase("verdict");
      setPicked(pick);
    },
    [round],
  );

  useEffect(() => {
    if (phase !== "verdict") return;
    const id = window.setTimeout(() => {
      phaseRef.current = "reveal";
      setPhase("reveal");
    }, VERDICT_MS);
    return () => window.clearTimeout(id);
  }, [phase]);

  // New round
  useLayoutEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    roundStart.current = performance.now();
    phaseRef.current = "guess";
    setPhase("guess");
    setPicked(null);
    const id = window.setTimeout(() => choose(null), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index, choose]);

  const next = useCallback(() => {
    if (phaseRef.current !== "reveal") return;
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

  // Keyboard: ← / 1 picks the left country, → / 2 the right. Enter continues.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phaseRef.current === "guess") {
        if (e.key === "ArrowLeft" || e.key === "1") choose(0);
        if (e.key === "ArrowRight" || e.key === "2") choose(1);
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [choose, next]);

  const score = sumPoints(answers);
  const last = phase !== "guess" ? answers[answers.length - 1] : undefined;
  const streak = streakOf(answers, (a) => a.correct);

  const big = round.answer === 0 ? round.a : round.b;

  return (
    <div className={m.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          !last ? (
            <>Which is <b className={s.what}>bigger</b> in real life?</>
          ) : last.correct ? (
            <PointsLine points={last.points} parts={[`${last.base}`, `${last.bonus} speed`]} multiplier={last.multiplier} />
          ) : (
            <Miss>{last.pick === null ? "Out of time" : "Wrong"} · {big.name} is bigger</Miss>
          )
        }
        score={score}
        timer={phase === "guess" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />

      {phase !== "reveal" ? (
        <>
          <div className={s.pair} key={`p${index}`} data-phase={phase}>
            <Card country={round.a} tone="a" onPick={() => choose(0)} verdict={phase === "verdict" ? cardVerdict(round, 0, picked) : undefined} />
            <Card country={round.b} tone="b" onPick={() => choose(1)} verdict={phase === "verdict" ? cardVerdict(round, 1, picked) : undefined} />
            <span className={s.or} aria-hidden>
              or
            </span>
          </div>
          <div className={m.foot}>
            {streak >= 2 ? <span className={k.chip}>Combo <b>×{comboMultiplier(streak).toFixed(1)}</b></span> : <p className={k.hint}>Both are drawn the same size. Tap the one that is bigger in real life.</p>}
          </div>
        </>
      ) : (
        <Reveal key={`r${index}`} round={round} answer={last!} onNext={next} isLast={index + 1 === ROUNDS} />
      )}
    </div>
  );
}

type CardVerdict = "right" | "wrong" | "answer" | "other";

/** What a card shows during the flash: your pick right or wrong, and where the answer was. */
function cardVerdict(round: Round, side: 0 | 1, picked: 0 | 1 | null): CardVerdict {
  if (side === picked) return side === round.answer ? "right" : "wrong";
  return side === round.answer ? "answer" : "other";
}

function Card({ country, tone, onPick, verdict }: { country: Country; tone: "a" | "b"; onPick: () => void; verdict?: CardVerdict }) {
  return (
    <button type="button" className={`${k.stage} ${s.card}`} data-tone={tone} data-verdict={verdict} onClick={onPick} disabled={!!verdict} aria-label={country.name}>
      <SlabView d={country.d} box={country.box} hue={HUE[tone]} depth={10} className={s.shape} aria-hidden />
      <span className={`${k.keycap} ${s.key}`} aria-hidden>
        {tone === "a" ? "←" : "→"}
      </span>
      <span className={s.name}>{country.name}</span>
      {(verdict === "right" || verdict === "wrong") && (
        <span className={s.stamp} aria-hidden>
          {verdict === "right" ? "✓" : "✕"}
        </span>
      )}
      {verdict === "answer" && <span className={s.answerTag}>Bigger</span>}
    </button>
  );
}

/** Both countries at their true size, one on top of the other: the smaller one shrinks from the size it was drawn at. */
function Reveal({ round, answer, onNext, isLast }: { round: Round; answer: Answer; onNext: () => void; isLast: boolean }) {
  const [grown, setGrown] = useState(false);
  const [ref, size] = useSize();
  useEffect(() => {
    const id = window.setTimeout(() => setGrown(true), 260);
    return () => window.clearTimeout(id);
  }, []);

  const extent = (c: Country) => Math.max(...c.box.map(Math.abs)) * c.unit; // km from centroid
  const big = round.answer === 0 ? round.a : round.b;
  const small = big === round.a ? round.b : round.a;
  const E = Math.max(extent(big), extent(small)) * 1.08;
  const km = (E * 2) / (Math.min(size.w, size.h) || 320); // in a screen pixel
  // Before the morph, the small country is shown at the size it had in the side-by-side view.
  const start = (extent(big) / extent(small)) * 0.92;
  const toneOf = (c: Country) => (c === round.a ? "a" : "b");
  const shape = (c: Country) => (
    <g key={c.name} className={s.morph} style={{ transform: `scale(${c === small && !grown ? start : 1})` }}>
      <g transform={`scale(${c.unit})`}>
        <Slab d={c.d} u={km / c.unit} hue={HUE[toneOf(c)]} depth={c === small ? 9 : 11} />
      </g>
    </g>
  );
  const picked = answer.pick === null ? null : answer.pick === 0 ? round.a : round.b;

  return (
    <div className={k.duo}>
      <div className={`${k.stage} ${s.stage}`}>
        <svg ref={ref} viewBox={`${-E} ${-E} ${E * 2} ${E * 2}`} className={s.overlay} aria-hidden>
          {/* draw the bigger one first so the smaller sits on top */}
          {shape(big)}
          {shape(small)}
        </svg>
        {!answer.correct && <AnswerMap answer={big.name} others={picked ? [picked.name] : []} className={s.answerMap} testId="landmass-answer-map" />}
        <span className={s.scale}>True size</span>
      </div>

      <div>
        <p className={s.head}>
          <b data-tone={toneOf(big)}>{big.name}</b> is {formatGap(round.ratio)}
        </p>
        <div className={s.bars}>
          {[big, small].map((c, n) => (
            <div key={c.name} className={s.bar} data-tone={toneOf(c)} style={{ "--part": c.area / big.area, animationDelay: `${n * 90}ms` } as CSSProperties}>
              <span>{c.name}</span>
              <span>{formatArea(c.area)}</span>
            </div>
          ))}
        </div>
        <p className={k.hint} style={{ textAlign: "center" }}>
          {picked ? `You picked ${picked.name}` : "You picked nothing"}
        </p>
        <div className={m.foot}>
          <button type="button" className={k.next} onClick={onNext} ref={focusNoScroll}>
            {isLast ? "See results" : "Next"} <span aria-hidden>→</span>
          </button>
        </div>
      </div>
    </div>
  );
}
