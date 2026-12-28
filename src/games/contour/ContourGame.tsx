"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { audioNow, freqOf, pluck, unlockAudio } from "@/games/kit/audio";
import { GameHud } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { Bars, Glyph, Lamps, sound, SoundStart, Speaker } from "@/games/kit/sound-kit";
import k from "@/games/kit/Stage.module.css";
import { useSize } from "@/games/kit/useSize";
import type { GameViewProps } from "@/platform/types";
import { Land } from "./Land";
import { type Answer, createRounds, degreeToSemis, LIVES, ROUNDS, scoreAnswer } from "./logic";
import s from "./Contour.module.css";

type Phase = "ready" | "listen" | "answer" | "result";
const LEVELS = ["Big leaps", "Five notes", "Small steps", "Quick and close"];

/** The staff behind the tune: five lines, as on paper. */
const STAFF = [0, 1, 2, 3, 4];

/** The notes of a shape as places on a card of w x h px. */
function shapePoints(shape: readonly number[], hi: number, w: number, h: number) {
  const n = shape.length;
  const [px, py] = [Math.max(24, w * 0.12), Math.max(24, h * 0.17)];
  return shape.map((d, i) => ({ x: px + (i * (w - 2 * px)) / (n - 1), y: h - py - (d / Math.max(4, hi)) * (h - 2 * py) }));
}

export function ContourGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [results, setResults] = useState<Answer[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [lit, setLit] = useState(-1);
  const resultsRef = useRef<Answer[]>([]);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const timers = useRef<number[]>([]);
  const [face, card] = useSize();
  const r = rounds[index]!;
  const lives = LIVES - results.filter((a) => !a.right).length;
  // All four shapes share one vertical scale, so heights compare honestly.
  const hi = Math.max(...r.options.flat());

  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => clear, []);
  const later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms));

  const play = useCallback(
    async (round = r, then: Phase = "answer") => {
      await unlockAudio();
      if (!gameStart.current) gameStart.current = performance.now();
      const t0 = audioNow() + 0.08;
      const step = round.noteMs / 1000;
      round.melody.forEach((d, i) => {
        pluck(freqOf(degreeToSemis(round.key, d)), { at: t0 + i * step, dur: step * 1.4, gain: 0.28 });
        later(80 + i * round.noteMs, () => setLit(i));
      });
      const end = 80 + round.melody.length * round.noteMs;
      later(end, () => setLit(-1));
      setPhase((p) => (p === "answer" || p === "result" ? p : "listen"));
      if (then === "answer")
        later(Math.max(0, end - 150), () =>
          setPhase((p) => {
            if (p === "listen") askedAt.current = performance.now();
            return p === "listen" ? "answer" : p;
          }),
        );
    },
    [r],
  );

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [onFinish]);

  const answer = (k: number) => {
    if (phase !== "answer") return;
    const ms = performance.now() - askedAt.current;
    clear();
    const right = k === r.answer;
    const a = scoreAnswer(right, ms, streakOf(resultsRef.current, (x) => x.right));
    resultsRef.current = [...resultsRef.current, a];
    setResults(resultsRef.current);
    setPicked(k);
    setLit(-1);
    setPhase("result");
    const out = resultsRef.current.filter((x) => !x.right).length >= LIVES || index + 1 >= ROUNDS;
    // A wrong pick replays the tune while its real shape lights up, note by note.
    if (!right) later(500, () => void play(r, "result"));
    later(right ? 1100 : 600 + r.melody.length * r.noteMs + 900, () => {
      if (out) return finish();
      setIndex(index + 1);
      setPicked(null);
      setLit(-1);
      setPhase("listen");
      void play(rounds[index + 1]!);
    });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === "ready" && (e.key === " " || e.key === "Enter")) {
        e.preventDefault();
        return void play();
      }
      const k = Number(e.key) - 1;
      if (k >= 0 && k < 4) answer(k);
      if (e.key.toLowerCase() === "r" && phase === "answer") void play(r, "answer");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const res = phase === "result" ? results[index] : undefined;
  // A dot as big as the card can carry.
  const dot = Math.max(7, Math.min(13, card.h / 17, card.w / 22));
  const drawn = card.w > 0;

  return (
    <div className={s.game} data-nofx>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Tune"
        prompt={res ? <PointsLine points={res.points} parts={["100 right", `${res.speed} speed`]} multiplier={res.mult} missText="Not that one" /> : phase === "ready" ? "Sound on" : "Which shape is it?"}
        score={sumPoints(results)}
        lives={{ left: lives, total: LIVES }}
      />
      <div className={k.duo}>
        <div className={s.board}>
          <div className={`${s.grid} ${sound.wake}`} data-asleep={phase === "ready" || undefined} data-testid="contour-grid" data-answer={r.answer} data-phase={phase} data-result={res ? (res.right ? "right" : "wrong") : undefined}>
            {r.options.map((shape, n) => {
              const pts = shapePoints(shape, hi, card.w, card.h);
              const isAnswer = n === r.answer;
              const state = res ? (isAnswer ? "answer" : n === picked ? "picked" : "dim") : undefined;
              const path = pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
              return (
                <button key={n} type="button" className={`${k.option} ${s.card}`} style={{ "--n": n } as CSSProperties} data-state={state} data-testid={`contour-option-${n}`} aria-label={`Shape ${n + 1}`} disabled={phase !== "answer"} onClick={() => answer(n)}>
                  {drawn && <Land pts={pts} n={n} w={card.w} h={card.h} />}
                  <svg ref={n === 0 ? face : undefined} viewBox={`0 0 ${card.w || 1} ${card.h || 1}`} className={s.svg} aria-hidden>
                    {STAFF.map((i) => (
                      <line key={i} x1={14} x2={card.w - 14} y1={card.h * (0.2 + i * 0.15)} y2={card.h * (0.2 + i * 0.15)} className={s.staff} />
                    ))}
                    {drawn && (
                      <g key={`${index}${state ?? ""}`}>
                        <path d={path} className={s.edge} strokeWidth={dot * 1.15} transform={`translate(0 ${dot * 0.55})`} />
                        <path d={path} className={s.line} strokeWidth={dot * 0.95} pathLength={1} />
                        {pts.map((p, i) => (
                          <g key={i} className={s.dot} data-on={(isAnswer && res && lit === i) || undefined} style={{ transformOrigin: `${p.x}px ${p.y}px`, "--i": i } as CSSProperties}>
                            <circle cx={p.x} cy={p.y + dot * 0.4} r={dot * 1.08} className={s.edge} />
                            <circle cx={p.x} cy={p.y} r={dot} fill="#fff" />
                            <circle cx={p.x} cy={p.y} r={dot * 0.46} className={s.core} />
                          </g>
                        ))}
                        {isAnswer && res && (
                          <g className={s.comet} style={{ offsetPath: `path("${path}")` }}>
                            <circle r={dot * 2.3} className={s.glow} />
                            <circle r={dot * 1.3} fill="#fff" />
                          </g>
                        )}
                      </g>
                    )}
                  </svg>
                  <span className={`${k.keycap} ${s.num}`}>{n + 1}</span>
                  {isAnswer && res?.right && <Spark tone="good" sparks={16} spread={110} />}
                </button>
              );
            })}
          </div>
          {phase === "ready" && <SoundStart title="Tap to hear the first tune" note="Then pick the line that draws it. Higher is a higher note." onClick={() => void play()} />}
        </div>

        <div className={s.side}>
          <div className={s.player}>
            <Speaker beat={lit} />
            <span className={s.meter}>
              <Lamps total={r.melody.length} now={lit} done={Math.max(0, lit)} />
              <Bars on={lit >= 0} count={7} />
            </span>
            <Speaker beat={lit} />
          </div>
          <div className={sound.row}>
            <button type="button" className={k.quiet} onClick={() => void play(r, "answer")} disabled={phase !== "answer"}>
              <Glyph name="again" size={20} /> Hear again
            </button>
            <span className={k.chip}>{LEVELS[r.level]}</span>
          </div>
          <p className={`${k.hint} ${s.hint}`}>Higher on the card is a higher note. Answer fast for a speed bonus.</p>
        </div>
      </div>
    </div>
  );
}
