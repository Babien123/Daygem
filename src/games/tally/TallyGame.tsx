"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import type { GameViewProps } from "@/platform/types";
import { type Answer, apply, createChains, ROUNDS, scoreAnswer } from "./logic";
import s from "./Tally.module.css";

type Phase = "ready" | "stream" | "answer" | "result";
const ANSWER_MS = 10_000;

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
    c.ops.forEach((_, k) => ids.push(window.setTimeout(() => setStep(k), (k + 1) * c.pace)));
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

  useEffect(() => {
    if (phase !== "answer") return;
    const id = window.setTimeout(() => submit(typed), ANSWER_MS);
    return () => window.clearTimeout(id);
  }, [phase, submit, typed]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) {
      setIndex(index + 1);
      setPhase("stream");
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ perfect: all.every((a) => a.right), score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  const key = (k: string) => {
    if (phase !== "answer") return;
    if (k === "⌫") return setTyped((t) => t.slice(0, -1));
    if (k === "✓") return submit(typed);
    setTyped((t) => (t.length >= 3 ? t : t + k));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === "ready" && (e.key === "Enter" || e.key === " ")) return setPhase("stream");
      if (phase === "result" && e.key === "Enter") return next();
      if (/^[0-9]$/.test(e.key)) key(e.key);
      if (e.key === "Backspace") key("⌫");
      if (e.key === "Enter") key("✓");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const res = phase === "result" ? results[index] : undefined;
  const op = step >= 0 ? c.ops[step] : null;
  const trail: number[] = [c.start];
  for (const o of c.ops) trail.push(apply(trail[trail.length - 1]!, o));

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Chain"
        prompt={res ? <PointsLine points={res.points} parts={["150 right", `${res.speed} speed`, ...(c.ops.length > 4 ? [`${(c.ops.length - 4) * 20} length`] : [])]} multiplier={1} missText={`It was ${c.answer}`} /> : phase === "answer" ? "What's the total?" : "Keep a running total"}
        score={sumPoints(results)}
        timer={phase === "answer" ? { key: `a${index}`, ms: ANSWER_MS } : null}
      />
      <div className={s.stage} data-testid="tally-stage" data-phase={phase} data-answer={c.answer}>
        {phase === "ready" && (
          <button type="button" className={s.start} onClick={() => setPhase("stream")} autoFocus>
            Start
            <span>{c.ops.length} steps · a new one every {(c.pace / 1000).toFixed(1)} s</span>
          </button>
        )}
        {phase === "stream" && (
          <span key={step} className={s.big} data-kind={op ? "op" : "start"}>
            {op ? `${op.kind} ${op.n}` : c.start}
          </span>
        )}
        {phase === "answer" && <span className={`${s.big} ${s.typed}`}>{typed || "_"}</span>}
        {phase === "result" && (
          <div className={s.trail}>
            {trail.map((v, k) => (
              <span key={k} className={s.trailItem} style={{ animationDelay: `${k * 60}ms` }}>
                {k > 0 && <span className={s.trailOp}>{`${c.ops[k - 1]!.kind}${c.ops[k - 1]!.n}`}</span>}
                <b data-last={k === trail.length - 1 || undefined}>{v}</b>
              </span>
            ))}
            <span className={s.yours} data-right={res?.right || undefined}>
              You: {res?.given ?? "–"}
            </span>
          </div>
        )}
        {phase === "stream" && (
          <div className={s.dots}>
            {[-1, ...c.ops.map((_, k) => k)].map((k) => (
              <span key={k} data-on={k <= step || undefined} />
            ))}
          </div>
        )}
      </div>
      <div className={s.pad} data-disabled={phase !== "answer" || undefined}>
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "✓"].map((k) => (
          <button key={k} type="button" className={s.key} data-k={k} onClick={() => key(k)} disabled={phase !== "answer"} aria-label={k === "⌫" ? "Delete" : k === "✓" ? "Submit" : k}>
            {k}
          </button>
        ))}
      </div>
      {phase === "result" && (
        <div className={s.footer}>
          <button type="button" className={s.next} onClick={next} ref={focusNoScroll}>
            {index + 1 < ROUNDS ? "Next chain" : "See results"} →
          </button>
        </div>
      )}
    </div>
  );
}
