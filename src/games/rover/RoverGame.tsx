"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef } from "react";
import { paint } from "@/components/play/palette";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { PointsLine } from "@/games/kit/PointsLine";
import { Scene } from "@/games/kit/Scene";
import { useQuizRounds } from "@/games/kit/spatial-quiz";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { Craters, Flag, OrderArrow, Pad, RoverIcon } from "./Art";
import { type Answer, createRounds, drive, type Move, type Round, ROUNDS, scoreAnswer, SQUARE_MS } from "./logic";
import s from "./Rover.module.css";

/** Every kind of order has its own colour, so left and right are never mixed up at a glance. */
const ORDER: Record<Move["kind"], { label: string; short: string; hue: "amber" | "ice" | "pink" | "violet" }> = {
  F: { label: "forward", short: "", hue: "amber" },
  L: { label: "turn left", short: "left", hue: "ice" },
  R: { label: "turn right", short: "right", hue: "pink" },
  U: { label: "about turn", short: "back", hue: "violet" },
};
/** In backwards rounds the rover first has to get back to where it started. */
const BACK_MS = 520;
const at = ([x, y]: readonly [number, number]) => ({ transform: `translate(${x * 100}%, ${y * 100}%)` });

export function RoverGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed, difficulty), [seed, difficulty]);
  const [bursts, burst] = useBursts();
  const quiz = useQuizRounds<Answer>({ count: ROUNDS, roundMs: (i) => rounds[i]!.ms, onTimeout: () => tap(null), onFinish });
  const { index, phase, answer: a } = quiz;
  const r: Round = rounds[index]!;

  const tap = useCallback(
    (c: [number, number] | null) => {
      if (phase !== "ask") return;
      const res = scoreAnswer(r, c, quiz.elapsed(), quiz.streak());
      quiz.record(res);
      if (res.correct) burst({ x: ((r.answer[0] + 0.5) / r.size) * 100, y: ((r.answer[1] + 0.5) / r.size) * 100, tone: res.multiplier > 1.2 ? "great" : "good", sparks: 12 });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [phase, r, quiz.record],
  );

  const reveal = phase === "reveal";
  const backwards = r.kind === "start";
  // After your answer the rover drives the whole route, order by order.
  const rover = useRef<HTMLSpanElement>(null);
  const trip = useMemo(() => drive(r, backwards ? BACK_MS : 260), [r, backwards]);
  useEffect(() => {
    const el = rover.current;
    if (!reveal || !el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const on = { duration: trip.total, fill: "both" } as const;
    const frames: Keyframe[] = trip.spots.map(({ x, y, t }) => ({ ...at([x, y]), opacity: 1, offset: t / trip.total, easing: "cubic-bezier(0.4, 0, 0.6, 1)" }));
    if (backwards) {
      const half = (BACK_MS * 0.45) / trip.total;
      frames.splice(0, 1, { ...at(r.end), opacity: 1, offset: 0 }, { ...at(r.end), opacity: 0, offset: half }, { ...at(r.start), opacity: 0, offset: half });
    }
    const runs = [
      el.animate(frames, on),
      el.firstElementChild!.animate(trip.turns.map(({ deg, t }) => ({ transform: `rotate(${deg}deg)`, offset: t / trip.total, easing: "cubic-bezier(0.34, 1.2, 0.64, 1)" })), on),
    ];
    const there = window.setTimeout(() => sfx.place(), trip.total);
    return () => {
      window.clearTimeout(there);
      runs.forEach((a) => a.cancel());
    };
  }, [reveal, trip, backwards, r]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === "reveal" && e.key === "Enter") quiz.next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, quiz]);

  const tone = a ? (a.correct ? "right" : a.off === 1 ? "near" : "wrong") : "idle";
  const ask = backwards ? "It stopped here. Where did it start?" : "Where does the rover stop?";
  const n = r.size;
  const pose = reveal ? { at: r.end, dir: r.endDir } : { at: r.shown, dir: r.shownDir };
  // Each square of the route shows its track as the rover passes it.
  const tracks: { d: string; t: number }[] = [];
  let step = 0;
  r.moves.forEach((m, i) => {
    if (m.kind !== "F") return;
    for (let q = 0; q < m.n; q++, step++) {
      const [p, to] = [r.path[step]!, r.path[step + 1]!];
      tracks.push({ d: `M${p[0] + 0.5} ${p[1] + 0.5}L${to[0] + 0.5} ${to[1] + 0.5}`, t: trip.orders[i]! + q * SQUARE_MS });
    }
  });

  return (
    <div className={s.game} data-testid="rover" data-phase={phase} data-round={index} data-answer={r.answer.join(",")} data-kind={r.kind}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Route"
        prompt={
          phase === "ask" ? (
            ask
          ) : a?.correct ? (
            <PointsLine points={a.points} parts={["100 right", `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <PointsLine points={a?.points ?? 0} parts={["one square off"]} multiplier={1} missText={a?.tapped ? "Not there" : "Time's up"} />
          )
        }
        score={quiz.score}
        timer={phase === "ask" ? { key: `t${index}`, ms: r.ms } : null}
      />

      <div className={k.duo}>
        <div className={`${k.stage} ${s.stage}`} data-tone={tone}>
          <Scene kind="hills" className={s.dunes} />
          <div className={`${k.fit} ${s.fit}`}>
            <div className={s.board} style={{ "--n": n } as CSSProperties} key={`b${index}`} data-testid="rover-board">
              {Array.from({ length: n * n }, (_, i) => {
                const x = i % n;
                const y = Math.floor(i / n);
                const isAns = reveal && x === r.answer[0] && y === r.answer[1];
                const isTap = reveal && a?.tapped && a.tapped[0] === x && a.tapped[1] === y;
                return (
                  <button
                    key={i}
                    type="button"
                    className={s.cell}
                    data-cell={`${x},${y}`}
                    data-alt={(x + y) % 2 || undefined}
                    data-state={isAns ? "answer" : isTap ? "picked" : undefined}
                    disabled={phase !== "ask"}
                    onClick={() => tap([x, y])}
                    aria-label={`Square ${String.fromCharCode(65 + x)}${y + 1}`}
                  />
                );
              })}
              <Craters size={n} seed={index + 1} />
              {(reveal || !backwards) && (
                <span className={s.spot} style={at(r.start)}>
                  <Pad className={s.pad} />
                </span>
              )}
              {reveal && (
                <svg viewBox={`0 0 ${n} ${n}`} className={s.route} aria-hidden>
                  {tracks.map((q, i) => (
                    <path key={i} d={q.d} style={{ animationDelay: `${q.t + SQUARE_MS * 0.5}ms` }} />
                  ))}
                </svg>
              )}
              {(reveal || backwards) && (
                <span className={s.spot} data-corner={backwards || undefined} style={at(r.end)}>
                  <Flag className={s.flag} />
                </span>
              )}
              {reveal && a?.tapped && !a.correct && (
                <span className={s.spot} style={at(a.tapped)}>
                  <svg viewBox="0 0 100 100" className={s.cross} aria-hidden>
                    <path d="M32 32L68 68M68 32L32 68" />
                  </svg>
                </span>
              )}
              <span ref={rover} className={`${s.spot} ${s.rover}`} style={at(pose.at)} aria-label={`Rover facing ${["north", "east", "south", "west"][r.shownDir]}`}>
                <RoverIcon dir={pose.dir} />
              </span>
              <Bursts bursts={bursts} />
            </div>
          </div>
        </div>

        <div className={s.side}>
          <p className={`${k.hint} ${s.ask}`}>
            {phase === "ask"
              ? backwards
                ? "These orders brought it to the flag:"
                : "Orders, in turn:"
              : a?.correct
                ? "Right on the spot."
                : backwards
                  ? "From the pad, the orders lead to the flag."
                  : "Follow the track to see where it went."}
          </p>
          <ol className={s.orders} key={`o${index}`} data-testid="rover-orders" data-count={r.moves.length} style={{ "--cols": r.moves.length <= 4 ? r.moves.length : r.moves.length <= 6 ? 3 : 4 } as CSSProperties}>
            {r.moves.map((m, i) => (
              <li key={i} className={s.order} data-run={reveal || undefined} style={{ ...paint(ORDER[m.kind].hue), "--i": i, "--t": `${trip.orders[i]}ms` } as CSSProperties}>
                <span className={s.nr}>{i + 1}</span>
                <span className={s.icon}>
                  <OrderArrow kind={m.kind} />
                  {m.kind === "F" && <b>{m.n}</b>}
                </span>
                <span className={s.label} data-short={ORDER[m.kind].short}>{ORDER[m.kind].label}</span>
              </li>
            ))}
          </ol>
          <div className={s.foot}>
            {reveal ? (
              <button type="button" className={k.next} onClick={quiz.next} ref={focusNoScroll} data-testid="next">
                {index + 1 < ROUNDS ? "Next route" : "See results"} →
              </button>
            ) : (
              <p className={k.hint}>Left and right are the rover&apos;s own, from where its nose points.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
