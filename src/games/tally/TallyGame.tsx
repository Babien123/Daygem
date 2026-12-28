"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type HueId, paint } from "@/components/play/palette";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { Burst, NumberPad, type PadKey, typeKey } from "@/games/kit/numbersKit";
import { Orb } from "@/games/kit/Orb";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps } from "@/platform/types";
import { type Answer, apply, createChains, type Op, ROUNDS, scoreAnswer } from "./logic";
import s from "./Tally.module.css";

type Phase = "ready" | "stream" | "answer" | "result";
const ANSWER_MS = 10_000;

/** Warm cards make the total grow, cool ones make it shrink. The totals themselves are indigo. */
const HUE: Record<Op["kind"], HueId> = { "+": "gold", "×": "orange", "−": "ice", "÷": "violet" };

/** The card with the number a step has: null is the starting number. */
function Card({ op, start, way }: { op: Op | null; start: number; way: "in" | "out" }) {
  return (
    <span className={`${k.tile} ${s.card} num`} data-way={way} style={paint(op ? HUE[op.kind] : "indigo")} aria-hidden={way === "out" || undefined}>
      {op ? (
        <span className={s.sum}>
          <i>{op.kind}</i>
          {op.n}
        </span>
      ) : (
        <>
          <span className={s.from}>Start with</span>
          <span className={s.sum}>{start}</span>
        </>
      )}
    </span>
  );
}

export function TallyGame({ seed, onFinish }: GameViewProps) {
  const chains = useMemo(() => createChains(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [step, setStep] = useState(-1);
  const [typed, setTyped] = useState("");
  const [results, setResults] = useState<Answer[]>([]);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const resultsRef = useRef<Answer[]>([]);
  const finished = useRef(false);
  const c = chains[index]!;

  // Stream the chain: the start number, then each operation.
  useEffect(() => {
    if (phase !== "stream") return;
    if (!gameStart.current) gameStart.current = performance.now();
    const ids: number[] = [];
    setStep(-1);
    c.ops.forEach((_, i) => ids.push(window.setTimeout(() => setStep(i), (i + 1) * c.pace)));
    ids.push(
      window.setTimeout(() => {
        askedAt.current = performance.now();
        setTyped("");
        setPhase("answer");
      }, (c.ops.length + 1) * c.pace),
    );
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [phase, c]);

  const submit = useCallback(
    (value: string) => {
      if (phase !== "answer") return;
      const a = scoreAnswer(c, value === "" ? null : Number(value), performance.now() - askedAt.current);
      resultsRef.current = [...resultsRef.current, a];
      setResults(resultsRef.current);
      setPhase("result");
    },
    [phase, c],
  );

  // Out of time: what is typed counts. Read through a ref, so typing doesn't wind the clock back up.
  const timeUp = useRef(() => {});
  timeUp.current = () => submit(typed);
  useEffect(() => {
    if (phase !== "answer") return;
    const id = window.setTimeout(() => timeUp.current(), ANSWER_MS);
    return () => window.clearTimeout(id);
  }, [phase]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) {
      setIndex(index + 1);
      setStep(-1);
      setPhase("stream");
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ perfect: all.every((a) => a.right), score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  // The number pad listens to the digits, Backspace and Enter itself.
  const onPad = (key: PadKey) => {
    if (phase !== "answer") return;
    if (key !== "ok") setTyped((t) => typeKey(t, key, 3));
    else if (typed !== "") submit(typed);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === "ready" && (e.key === "Enter" || e.key === " ")) return setPhase("stream");
      if (phase === "result" && e.key === "Enter") return next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const res = phase === "result" ? results[index] : undefined;
  const trail: number[] = [c.start];
  for (const o of c.ops) trail.push(apply(trail[trail.length - 1]!, o));
  /** Cards still on their way, blank until they are here. */
  const waiting = phase === "ready" ? 3 : phase === "stream" ? Math.min(3, c.ops.length - 1 - step) : 0;

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Chain"
        prompt={res ? <PointsLine points={res.points} parts={["150 right", `${res.speed} speed`, ...(c.ops.length > 4 ? [`${(c.ops.length - 4) * 20} length`] : [])]} multiplier={1} missText={`It was ${c.answer}`} /> : phase === "answer" ? "What's the total?" : "Keep a running total"}
        score={sumPoints(results)}
        timer={phase === "answer" ? { key: `a${index}`, ms: ANSWER_MS } : null}
        wins={results.map((r) => r.right)}
      />
      <div className={`${k.duo} ${s.duo}`} data-phase={phase}>
        <div className={`${k.stage} ${s.stage}`} data-testid="tally-stage" data-phase={phase} data-answer={c.answer} data-right={res ? res.right : undefined}>
          <svg className={s.rays} viewBox="0 0 400 400" preserveAspectRatio="none" aria-hidden>
            <path d="M330 40-60 96-60 60ZM330 40-60 210-60 168ZM330 40-60 372-60 300ZM330 40 40 460-10 460ZM330 40 150 460 110 460ZM330 40 262 460 226 460ZM330 40 372 460 338 460ZM330 40 460 330 460 268ZM330 40 460 160 460 122Z" />
          </svg>
          <span className={s.glow} aria-hidden />
          {waiting > 0 && (
            <span key={`w${index}-${step}`} className={s.queue} data-moving={phase === "stream" || undefined} aria-hidden>
              {Array.from({ length: waiting }, (_, i) => (
                <span key={i} className={`${k.tile} ${s.far}`} data-n={i} />
              ))}
            </span>
          )}
          {phase === "ready" && (
            <div className={s.ready}>
              <p className={s.about}>
                <b className="num">{c.ops.length}</b> steps, a new one every <b className="num">{(c.pace / 1000).toFixed(1)}</b> s
              </p>
              <button type="button" className={`${k.next} ${s.start}`} onClick={() => setPhase("stream")} ref={focusNoScroll}>
                Start
              </button>
            </div>
          )}
          {phase === "stream" && (
            <>
              {step >= 0 && <Card key={`out${step}`} way="out" op={step > 0 ? c.ops[step - 1]! : null} start={c.start} />}
              <Card key={`in${step}`} way="in" op={step >= 0 ? c.ops[step]! : null} start={c.start} />
            </>
          )}
          {phase === "answer" && (
            <>
              <Card way="out" op={c.ops[c.ops.length - 1]!} start={c.start} />
              <span className={`${k.tile} ${s.card} ${s.total} num`} style={paint("indigo")} data-way="in">
                <span className={s.equals}>
                  <Orb hue="gold" label="=" />
                </span>
                <span key={typed} className={s.typed} data-empty={typed === "" || undefined}>
                  {typed || "?"}
                </span>
              </span>
            </>
          )}
          {res && (
            <div className={s.result}>
              <p className={s.yours} data-right={res.right || undefined}>
                {res.right ? "Spot on" : res.given === null ? "No answer" : `You said ${res.given}`}
              </p>
              <div className={s.trail} style={{ ["--rows" as string]: trail.length }}>
                {trail.map((v, i) => {
                  const op = i > 0 ? c.ops[i - 1]! : null;
                  const last = i === trail.length - 1;
                  return (
                    <span key={i} className={s.item} style={{ ["--i" as string]: i }}>
                      {op && (
                        <span className={`${s.op} num`} style={paint(HUE[op.kind])}>
                          {op.kind}
                          {op.n}
                        </span>
                      )}
                      <b className={`${k.tile} num`} style={paint(last ? "green" : "indigo")} data-last={last || undefined}>
                        {v}
                        {last && res.right && <Burst k={index + 1} color="#ffc845" />}
                      </b>
                    </span>
                  );
                })}
              </div>
            </div>
          )}
          {phase === "stream" && (
            <div className={s.dots} aria-hidden>
              {[-1, ...c.ops.map((_, i) => i)].map((i) => (
                <span key={i} data-on={i <= step || undefined} />
              ))}
            </div>
          )}
        </div>
        <div className={s.side} data-done={!!res || undefined}>
          <div className={s.pad}>
            <NumberPad onKey={onPad} disabled={phase !== "answer"} />
          </div>
          <div className={s.foot}>
            {res && (
              <button type="button" className={`${k.next} ${s.next}`} onClick={next}>
                {index + 1 < ROUNDS ? "Next chain" : "See results"} →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
