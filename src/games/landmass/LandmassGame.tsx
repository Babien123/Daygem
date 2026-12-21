"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnswerMap } from "@/games/kit/AnswerMap";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, type Country, createRounds, formatArea, formatGap, type Round, ROUND_MS, ROUNDS, scoreAnswer } from "./logic";
import s from "./Landmass.module.css";

type Phase = "guess" | "verdict" | "reveal";
/** How long the right/wrong flash stays on the cards before the true-scale reveal. */
const VERDICT_MS = 950;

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
  useEffect(() => {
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

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={phase === "guess" ? "Which is bigger?" : last?.correct ? "Correct" : last?.pick === null ? "Out of time" : "Wrong"}
        score={score}
        timer={phase === "guess" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />

      {phase !== "reveal" ? (
        <>
          <div className={s.pair} key={`p${index}`} data-phase={phase}>
            <Silhouette country={round.a} tone="a" onPick={() => choose(0)} verdict={phase === "verdict" ? cardVerdict(round, 0, picked) : undefined} />
            <span className={s.vs} aria-hidden>
              or
            </span>
            <Silhouette country={round.b} tone="b" onPick={() => choose(1)} verdict={phase === "verdict" ? cardVerdict(round, 1, picked) : undefined} />
          </div>
          <div className={s.footer}>
            {phase === "verdict" ? (
              <span className={s.flashText} data-correct={last?.correct}>
                {last?.correct ? `Correct  +${last.points}` : last?.pick === null ? "Out of time" : "Wrong"}
              </span>
            ) : streak >= 2 ? (
              <span className={s.combo}>Combo × {comboMultiplier(streak).toFixed(1)}</span>
            ) : (
              <span className={s.hint}>Both drawn the same size. Tap the one that is bigger in real life.</span>
            )}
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

function Silhouette({ country, tone, onPick, verdict }: { country: Country; tone: "a" | "b"; onPick: () => void; verdict?: CardVerdict }) {
  const [x0, y0, x1, y1] = country.box;
  const pad = Math.max(x1 - x0, y1 - y0) * 0.08;
  return (
    <button type="button" className={s.card} data-tone={tone} data-verdict={verdict} onClick={onPick} disabled={!!verdict} aria-label={country.name}>
      <svg viewBox={`${x0 - pad} ${y0 - pad} ${x1 - x0 + pad * 2} ${y1 - y0 + pad * 2}`} className={s.shape} aria-hidden>
        <path d={country.d} vectorEffect="non-scaling-stroke" />
      </svg>
      <span className={s.name}>{country.name}</span>
      <span className={s.key} aria-hidden>
        {tone === "a" ? "←" : "→"}
      </span>
      {(verdict === "right" || verdict === "wrong") && (
        <span className={s.stamp} data-verdict={verdict} aria-hidden>
          {verdict === "right" ? "✓" : "✕"}
        </span>
      )}
      {verdict === "answer" && <span className={s.answerTag}>Bigger</span>}
    </button>
  );
}

/** Both countries morph to true relative scale, overlaid at their centres. */
function Reveal({ round, answer, onNext, isLast }: { round: Round; answer: Answer; onNext: () => void; isLast: boolean }) {
  const [grown, setGrown] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setGrown(true), 120);
    return () => window.clearTimeout(id);
  }, []);

  const extent = (c: Country) => Math.max(...c.box.map(Math.abs)) * c.unit; // km from centroid
  const big = round.answer === 0 ? round.a : round.b;
  const small = big === round.a ? round.b : round.a;
  const E = Math.max(extent(big), extent(small)) * 1.08;
  // Before the morph, the small country is shown at the size it had in the side-by-side view.
  const start = (extent(big) / extent(small)) * 0.92;
  const toneOf = (c: Country) => (c === round.a ? "a" : "b");
  const shape = (c: Country) => (
    <g key={c.name} className={s.morph} data-tone={toneOf(c)} style={{ transform: `scale(${c === small && !grown ? start : 1})` }}>
      <path d={c.d} transform={`scale(${c.unit})`} vectorEffect="non-scaling-stroke" />
    </g>
  );
  const picked = answer.pick === null ? null : answer.pick === 0 ? round.a : round.b;

  return (
    <div className={s.reveal}>
      <div className={s.stage}>
        <svg viewBox={`${-E} ${-E} ${E * 2} ${E * 2}`} className={s.overlay} aria-hidden>
          {/* draw the bigger one first so the smaller sits on top */}
          {shape(big)}
          {shape(small)}
        </svg>
        {!answer.correct && (
          <AnswerMap answer={big.name} others={picked ? [picked.name] : []} className={s.answerMap} testId="landmass-answer-map" />
        )}
        <div className={s.legend}>
          {[round.a, round.b].map((c) => (
            <span key={c.name} className={c === round.a ? s.toneA : s.toneB}>
              {c.name} <span className="num">{formatArea(c.area)}</span>
            </span>
          ))}
        </div>
      </div>

      <div className={s.result}>
        <div className={s.banner} data-correct={answer.correct}>
          <span className={s.bannerIcon} aria-hidden>
            {answer.correct ? "✓" : "✕"}
          </span>
          <span>
            <span className={s.bannerTitle}>{answer.correct ? "Correct" : picked ? "Wrong" : "Out of time"}</span>
            <span className={s.bannerSub}>{picked ? `You picked ${picked.name}` : "No answer"}</span>
          </span>
        </div>
        <div className={s.compare}>
          <span className={s.compareHead}>
            <strong className={toneOf(big) === "a" ? s.toneA : s.toneB}>{big.name}</strong> is {formatGap(round.ratio)}
          </span>
          {[big, small].map((c) => (
            <div key={c.name} className={s.barRow}>
              <span className={s.barName}>{c.name}</span>
              <span className={s.barTrack}>
                <span className={s.bar} data-tone={toneOf(c)} style={{ width: `${(c.area / big.area) * 100}%` }} />
              </span>
              <span className={`${s.barPct} num`}>{Math.round((c.area / big.area) * 100)}%</span>
            </div>
          ))}
        </div>
        <PointsLine
          points={answer.points}
          parts={[`${answer.base}`, `${answer.bonus} speed`]}
          multiplier={answer.multiplier}
          missText={answer.pick === null ? "+0 · no answer" : "+0 · combo lost"}
        />
        <button type="button" className={s.next} onClick={onNext} ref={focusNoScroll}>
          {isLast ? "See results" : "Next"} <span aria-hidden>→</span>
        </button>
      </div>
    </div>
  );
}
