"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { HueId } from "@/components/play/palette";
import { toMap, WORLD } from "@/games/kit/atlas";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { growTo, MapBoard, MapPins } from "@/games/kit/MapBoard";
import m from "@/games/kit/MapBoard.module.css";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, latLabel, ROUND_MS, ROUNDS, scoreGuess } from "./logic";
import s from "./DueNorth.module.css";

type Phase = "order" | "reveal";
/** The colours of the four answer tiles, for their pins and parallels. */
const TONES: HueId[] = ["blue", "violet", "pink", "orange"];

export function DueNorthGame({ seed, theme, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed, theme), [seed, theme]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("order");
  const [guess, setGuess] = useState<number[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const guessRef = useRef<number[]>([]);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = rounds[index]!;

  const lock = useCallback(
    (g: number[]) => {
      if (phase !== "order") return;
      // Out of time: whatever's left goes on in the order shown.
      const full = g.length ? [...g, ...[0, 1, 2, 3].filter((k) => !g.includes(k))] : null;
      const a = scoreGuess(r, full, performance.now() - askedAt.current, streakOf(answersRef.current, (x) => x.perfect));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      if (full) setGuess(full);
      setPhase("reveal");
    },
    [phase, r],
  );

  useLayoutEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    askedAt.current = performance.now();
    guessRef.current = [];
    setGuess([]);
    setPhase("order");
  }, [index]);

  useEffect(() => {
    if (phase !== "order") return;
    const id = window.setTimeout(() => lock(guessRef.current), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [phase, lock]);

  const tap = (k: number) => {
    if (phase !== "order") return;
    const g = guessRef.current;
    if (g.length >= 4) return;
    const at = g.indexOf(k);
    const nextG = at >= 0 ? g.slice(0, at) : [...g, k];
    guessRef.current = nextG;
    setGuess(nextG);
    if (at >= 0) sfx.back();
    else sfx.select(nextG.length);
    if (nextG.length === 3) {
      // The last one can only go at the bottom.
      const last = [0, 1, 2, 3].find((x) => !nextG.includes(x))!;
      guessRef.current = [...nextG, last];
      setGuess(guessRef.current);
      window.setTimeout(() => lock(guessRef.current), 380);
    }
  };

  const next = useCallback(() => {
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
      const k = Number(e.key);
      if (phase === "order" && k >= 1 && k <= 4) tap(k - 1);
      if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const a = phase === "reveal" ? answers[index] : undefined;
  const trueRank = (n: number) => r.order.indexOf(n);

  return (
    <div className={m.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "order" ? (
            <>Tap them from <b>north</b> to <b>south</b></>
          ) : a && a.points > 0 ? (
            <PointsLine points={a.points} parts={[`${a.pairs}/6 pairs`, ...(a.perfect ? ["100 perfect", `${a.speed} speed`] : [])]} multiplier={a.multiplier} />
          ) : (
            <Miss>{a?.guess.length ? "Upside down!" : "Time's up"}</Miss>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "order" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />

      <div className={k.duo}>
        <MapBoard
          sea="blue"
          land="ice"
          className={s.board}
          view={(aspect) => growTo([0, 14, WORLD.width, WORLD.height - 44], aspect)}
          data-phase={phase}
          over={
            <>
              {/* Four rungs from the top of the world to the bottom: the city you tap goes on the next one. */}
              <ol className={s.ladder} aria-hidden>
                {[0, 1, 2, 3].map((rung) => {
                  const city = guess[rung];
                  return (
                    <li key={rung} className={k.slot} data-now={(phase === "order" && rung === guess.length) || undefined}>
                      <i>{rung + 1}</i>
                      {city !== undefined && (
                        <span className={s.plate} key={city} data-tone={city}>
                          {r.cities[city]!.name}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
              <div className={s.compass} aria-hidden>
                <b>N</b>
                <i />
                <b>S</b>
              </div>
            </>
          }
        >
          {(u, box) => {
            if (phase !== "reveal") return null;
            const spots = r.order.map((n) => toMap([r.cities[n]!.lon, r.cities[n]!.lat]));
            return (
              <>
                {r.order.map((n, rank) => (
                  <g key={`${index}-${n}`} className={s.parallel} data-tone={n} style={{ ["--delay" as string]: `${rank * 160}ms` }}>
                    <line x1={box[0]} x2={box[0] + box[2]} y1={spots[rank]![1]} y2={spots[rank]![1]} />
                  </g>
                ))}
                <MapPins u={u} box={[box[0], box[1], box[2] - 52 * u, box[3]]} pins={r.order.map((n, rank) => ({ id: `${index}-${n}`, x: spots[rank]![0], y: spots[rank]![1], tone: TONES[n], delay: rank * 160, label: `${rank + 1}  ${r.cities[n]!.name}` }))} />
              </>
            );
          }}
        </MapBoard>

        <div>
          <div className={m.answers} key={`c${index}`}>
            {r.cities.map((c, n) => {
              const mine = guess.indexOf(n);
              const truth = trueRank(n);
              const state = phase === "order" ? (mine >= 0 ? "placed" : "idle") : mine === truth ? "right" : "wrong";
              return (
                <button key={c.name} type="button" className={`${k.option} ${m.answer} ${s.card}`} data-state={state} onClick={() => tap(n)} disabled={phase !== "order"} style={{ animationDelay: phase === "order" ? `${n * 60}ms` : undefined }}>
                  {mine >= 0 && <span className={s.rank}>{mine + 1}</span>}
                  <span>{c.name}</span>
                  <small>{c.country}</small>
                  {phase === "reveal" && (
                    <span className={m.fact}>
                      {latLabel(c.lat)} · #{truth + 1}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className={m.foot}>
            {phase === "order" ? (
              <p className={k.hint}>Tap a numbered city to undo. The last one fills itself in.</p>
            ) : (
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
