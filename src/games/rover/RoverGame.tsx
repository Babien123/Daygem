"use client";

import { type CSSProperties, useCallback, useEffect, useMemo } from "react";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { PointsLine } from "@/games/kit/PointsLine";
import { useQuizRounds } from "@/games/kit/spatial-quiz";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps } from "@/platform/types";
import { type Answer, createRounds, type Dir, type Move, type Round, ROUNDS, scoreAnswer } from "./logic";
import s from "./Rover.module.css";

const ORDER: Record<Move["kind"], [string, string]> = {
  F: ["↑", "Forward"],
  L: ["↰", "Turn left"],
  R: ["↱", "Turn right"],
  U: ["↶", "About turn"],
};

/** The rover itself: a small body with a bright nose, pointing up before rotation. */
export function RoverIcon({ dir, ghost }: { dir: Dir; ghost?: boolean }) {
  return (
    <svg viewBox="-10 -10 20 20" className={s.roverSvg} style={{ transform: `rotate(${dir * 90}deg)` }} data-ghost={ghost || undefined} aria-hidden>
      <rect x="-6.5" y="-5" width="13" height="12" rx="3" className={s.body} />
      <rect x="-8.6" y="-4" width="2.4" height="4.6" rx="1" className={s.wheel} />
      <rect x="6.2" y="-4" width="2.4" height="4.6" rx="1" className={s.wheel} />
      <rect x="-8.6" y="1.6" width="2.4" height="4.6" rx="1" className={s.wheel} />
      <rect x="6.2" y="1.6" width="2.4" height="4.6" rx="1" className={s.wheel} />
      <path d="M0 -9.4 L4.6 -3.4 L-4.6 -3.4 Z" className={s.nose} />
      <circle cx="0" cy="2" r="2.1" className={s.eye} />
    </svg>
  );
}

const at = (c: [number, number], n: number) => ({ left: `${((c[0] + 0.5) / n) * 100}%`, top: `${((c[1] + 0.5) / n) * 100}%` });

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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === "reveal" && e.key === "Enter") quiz.next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, quiz]);

  const reveal = phase === "reveal";
  const backwards = r.kind === "start";
  // The route drawn after answering, in board percentages.
  const route = r.path.map(([x, y]) => `${((x + 0.5) / r.size) * 100},${((y + 0.5) / r.size) * 100}`).join(" ");
  const tone = a ? (a.correct ? "right" : a.off === 1 ? "near" : "wrong") : "idle";
  const ask = backwards ? "It stopped here. Where did it start?" : "Where does the rover stop?";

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

      <div className={s.play}>
        <div className={`${k.stage} ${s.stage}`} data-tone={tone}>
          <div className={s.board} style={{ "--n": r.size } as CSSProperties} key={`b${index}`} data-testid="rover-board">
            {Array.from({ length: r.size * r.size }, (_, i) => {
              const x = i % r.size;
              const y = Math.floor(i / r.size);
              const isAns = reveal && x === r.answer[0] && y === r.answer[1];
              const isTap = reveal && a?.tapped && a.tapped[0] === x && a.tapped[1] === y;
              return (
                <button
                  key={i}
                  type="button"
                  className={s.cell}
                  data-cell={`${x},${y}`}
                  data-state={isAns ? "answer" : isTap ? "picked" : undefined}
                  disabled={phase !== "ask"}
                  onClick={() => tap([x, y])}
                  aria-label={`Square ${String.fromCharCode(65 + x)}${y + 1}`}
                />
              );
            })}
            {reveal && (
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={s.route} aria-hidden>
                <polyline points={route} pathLength={1} />
              </svg>
            )}
            {reveal && (
              <span className={s.marker} style={at(r.start, r.size)} data-kind="start" aria-hidden>
                start
              </span>
            )}
            <span
              className={s.rover}
              data-moving={(reveal && !backwards) || undefined}
              style={{ ...at(reveal && !backwards ? r.end : r.shown, r.size), "--n": r.size } as CSSProperties}
              aria-label={`Rover facing ${["north", "east", "south", "west"][r.shownDir]}`}
            >
              <RoverIcon dir={reveal && !backwards ? r.endDir : r.shownDir} />
            </span>
            <Bursts bursts={bursts} />
          </div>
        </div>

        <div className={s.side}>
          <p className={s.ask}>{backwards ? "These orders brought it here:" : "Orders, in turn:"}</p>
          <ol className={s.orders} key={`o${index}`} data-testid="rover-orders">
            {r.moves.map((m, i) => (
              <li key={i} className={s.order} data-kind={m.kind} style={{ animationDelay: `${i * 60}ms` }}>
                <span className={s.icon} aria-hidden>
                  {ORDER[m.kind][0]}
                </span>
                <span>
                  {ORDER[m.kind][1]}
                  {m.kind === "F" && <b className="num"> {m.n}</b>}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className={s.footer}>
        <span className={s.hint}>
          {phase === "ask"
            ? "Left and right are the rover's own, from where its nose points."
            : a?.correct
              ? "Right on the spot."
              : backwards
                ? "Run it from the start square and you land where it stopped."
                : "Follow the line to see where it went."}
        </span>
        {reveal && (
          <button type="button" className={k.next} onClick={quiz.next} ref={focusNoScroll} data-testid="next">
            {index + 1 < ROUNDS ? "Next route" : "See results"} →
          </button>
        )}
      </div>
    </div>
  );
}
