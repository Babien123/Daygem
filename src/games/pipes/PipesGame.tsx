"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { BOARDS, createBoards, depths, E, flow, N, type Result, rotateBy, S, scoreBoard, tapsBetween, W } from "./logic";
import s from "./Pipes.module.css";

type Phase = "play" | "flow" | "reveal";

export function PipesGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const boards = useMemo(() => createBoards(seed, difficulty), [seed, difficulty]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("play");
  const [turns, setTurns] = useState<number[]>(() => boards[0]!.start.map(() => 0));
  const [taps, setTaps] = useState(0);
  const [results, setResults] = useState<Result[]>([]);
  const resultsRef = useRef<Result[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const b = boards[index]!;
  const masks = useMemo(() => b.start.map((m, c) => rotateBy(m, turns[c] ?? 0)), [b, turns]);
  const lit = useMemo(() => flow(masks, b.n, b.source), [masks, b]);
  const depth = useMemo(() => depths(masks, b.n, b.source), [masks, b]);
  const litOutlets = b.outlets.filter((c) => lit.has(c)).length;
  const solved = lit.size === b.n * b.n;

  const end = useCallback(
    (ok: boolean) => {
      if (phase !== "play") return;
      const r = scoreBoard(b, ok, taps, lit.size, performance.now() - shownAt.current, streakOf(resultsRef.current, (x) => x.solved));
      resultsRef.current = [...resultsRef.current, r];
      setResults(resultsRef.current);
      if (ok) {
        sfx.solved();
        setPhase("flow");
      } else {
        sfx.timeUp();
        setPhase("reveal");
      }
    },
    [phase, b, taps, lit.size],
  );
  const endRef = useRef(end);
  endRef.current = end;

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    const id = window.setTimeout(() => endRef.current(false), boards[index]!.ms);
    return () => window.clearTimeout(id);
  }, [index, boards]);

  // Solved the moment the last tile joins.
  useEffect(() => {
    if (phase === "play" && solved) endRef.current(true);
  }, [solved, phase]);

  // Let the water run through before the score shows.
  useEffect(() => {
    if (phase !== "flow") return;
    const id = window.setTimeout(() => setPhase("reveal"), 900);
    return () => window.clearTimeout(id);
  }, [phase]);

  // A chime each time a new outlet lights up.
  const prevOutlets = useRef(0);
  useEffect(() => {
    if (litOutlets > prevOutlets.current && phase === "play") sfx.hit(litOutlets);
    prevOutlets.current = litOutlets;
  }, [litOutlets, phase]);

  const turn = (c: number, dir: 1 | -1) => {
    if (phase !== "play") return;
    sfx.tap();
    setTaps((t) => t + 1);
    setTurns((t) => t.map((k, i) => (i === c ? k + dir : k)));
  };

  const next = useCallback(() => {
    if (index + 1 < BOARDS) {
      const nb = boards[index + 1]!;
      setTurns(nb.start.map(() => 0));
      setTaps(0);
      prevOutlets.current = 0;
      setPhase("play");
      setIndex(index + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, boards, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, next]);

  const r = phase !== "play" ? results[index] : undefined;

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={BOARDS}
        label="Board"
        prompt={
          phase === "reveal" && r ? (
            r.solved ? (
              <PointsLine points={r.points} parts={["100 flowing", `${r.speed} speed`, `${r.tidy} tidy`]} multiplier={r.multiplier} silent />
            ) : (
              <span className={s.bad}>
                <MissSound />
                Time&apos;s up · +{r.points}
              </span>
            )
          ) : phase === "flow" ? (
            <span className={s.good}>It flows!</span>
          ) : (
            "Connect every pipe"
          )
        }
        score={sumPoints(results)}
        timer={phase === "play" ? { key: `t${index}`, ms: b.ms } : null}
      />

      <div className={s.stage} data-phase={phase} data-solved={r?.solved || undefined}>
        <div
          key={`b${index}`}
          className={s.board}
          style={{ gridTemplateColumns: `repeat(${b.n}, 1fr)` } as CSSProperties}
          data-testid="pipes-board"
          data-phase={phase}
          data-n={b.n}
        >
          {masks.map((m, c) => {
            const on = lit.has(c);
            const kind = c === b.source ? "source" : b.outlets.includes(c) ? "outlet" : "pipe";
            return (
              <button
                key={c}
                type="button"
                className={s.cell}
                data-on={on || undefined}
                data-kind={kind}
                data-need={tapsBetween(m, b.solution[c]!)}
                style={{ ["--d" as string]: depth[c], ["--i" as string]: (c % b.n) + Math.floor(c / b.n) } as CSSProperties}
                onClick={() => turn(c, 1)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  turn(c, -1);
                }}
                disabled={phase !== "play"}
                aria-label={`Tile ${(c % b.n) + 1}, ${Math.floor(c / b.n) + 1}`}
              >
                <Tile mask={b.start[c]!} turns={turns[c] ?? 0} kind={kind} />
              </button>
            );
          })}
        </div>
      </div>

      <div className={s.footer}>
        <div className={s.stats}>
          <span className={s.stat}>
            <b className="num" data-testid="pipes-outlets">
              {litOutlets}/{b.outlets.length}
            </b>{" "}
            outlets
          </span>
          <span className={s.stat}>
            <b className="num">{taps}</b> taps · par {b.par}
          </span>
        </div>
        {phase === "reveal" ? (
          <button type="button" className={s.next} onClick={next} autoFocus>
            {index + 1 < BOARDS ? "Next board" : "See results"} →
          </button>
        ) : (
          <span className={s.hint}>
            {b.n}×{b.n} · tap to turn
            <span className={s.desk}> · right-click turns back</span>
          </span>
        )}
      </div>
    </div>
  );
}

const ARM: [number, string][] = [
  [N, "M50 50 V0"],
  [E, "M50 50 H100"],
  [S, "M50 50 V100"],
  [W, "M50 50 H0"],
];

function Tile({ mask, turns, kind }: { mask: number; turns: number; kind: "source" | "outlet" | "pipe" }) {
  const d = ARM.filter(([bit]) => mask & bit)
    .map(([, p]) => p)
    .join(" ");
  return (
    <svg viewBox="0 0 100 100" className={s.svg} aria-hidden>
      <g className={s.spin} style={{ transform: `rotate(${turns * 90}deg)` }}>
        <path d={d} className={s.casing} />
        <path d={d} className={s.fluid} />
        <path d={d} className={s.shine} />
        {kind === "pipe" && <circle cx="50" cy="50" r="9" className={s.joint} />}
      </g>
      {kind === "outlet" && (
        <g className={s.outlet}>
          <circle cx="50" cy="50" r="21" className={s.ring} />
          <circle cx="50" cy="50" r="12" className={s.bulb} />
        </g>
      )}
      {kind === "source" && (
        <g className={s.source}>
          <circle cx="50" cy="50" r="26" className={s.halo} />
          <circle cx="50" cy="50" r="19" className={s.tank} />
          <path d="M50 38 C44 46 42 50 42 54 a8 8 0 0 0 16 0 c0 -4 -2 -8 -8 -16z" className={s.drop} />
        </g>
      )}
    </svg>
  );
}
