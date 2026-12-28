"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { BOARDS, createBoards, depths, flow, inlet, type Result, rotateBy, scoreBoard, tapsBetween } from "./logic";
import s from "./Pipes.module.css";
import { type Kind, Tile, TilePaint } from "./Tile";

type Phase = "play" | "flow" | "reveal";

export function PipesGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const boards = useMemo(() => createBoards(seed, difficulty), [seed, difficulty]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("play");
  const [turns, setTurns] = useState<number[]>(() => boards[0]!.start.map(() => 0));
  const [taps, setTaps] = useState(0);
  /** Where the newest water starts: tiles further on fill a moment later. */
  const [wave, setWave] = useState(0);
  /** What ran when time was up, and the tiles the game then turned right itself. */
  const [late, setLate] = useState<{ outlets: number; fixed: Set<number> } | null>(null);
  const [bursts, burst] = useBursts();
  const [results, setResults] = useState<Result[]>([]);
  const resultsRef = useRef<Result[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const b = boards[index]!;
  const masks = useMemo(() => b.start.map((m, c) => rotateBy(m, turns[c] ?? 0)), [b, turns]);
  const lit = useMemo(() => flow(masks, b.n, b.source), [masks, b]);
  const depth = useMemo(() => depths(masks, b.n, b.source), [masks, b]);
  const litOutlets = late?.outlets ?? b.outlets.filter((c) => lit.has(c)).length;
  const solved = lit.size === b.n * b.n;

  const end = useCallback(
    (ok: boolean) => {
      if (phase !== "play") return;
      const r = scoreBoard(b, ok, taps, lit.size, performance.now() - shownAt.current, streakOf(resultsRef.current, (x) => x.solved));
      resultsRef.current = [...resultsRef.current, r];
      setResults(resultsRef.current);
      if (ok) {
        sfx.solved();
        setWave(0);
        burst({ x: 50, y: 50, tone: "great", sparks: 26, spread: 1.5 });
        setPhase("flow");
      } else {
        sfx.timeUp();
        // Show how it goes: every tile that is still wrong turns itself, and the water runs all the way.
        const need = masks.map((m, c) => tapsBetween(m, b.solution[c]!));
        setLate({ outlets: litOutlets, fixed: new Set(need.flatMap((k, c) => (k ? [c] : []))) });
        setTurns((t) => t.map((k, c) => k + need[c]!));
        setWave(-3);
        setPhase("reveal");
      }
    },
    [phase, b, taps, lit.size, masks, litOutlets, burst],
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

  const turn = (c: number, dir: 1 | -1, el: HTMLElement) => {
    if (phase !== "play") return;
    sfx.tap();
    const after = masks.map((m, i) => (i === c ? rotateBy(m, dir) : m));
    const steps = depths(after, b.n, b.source);
    const fresh = [...flow(after, b.n, b.source)].filter((i) => !lit.has(i)).map((i) => steps[i]!);
    setWave(fresh.length ? Math.min(...fresh) : 0);
    setTaps((t) => t + 1);
    setTurns((t) => t.map((k, i) => (i === c ? k + dir : k)));
    // The tile lifts off the board while it turns.
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.animate({ zIndex: [3, 3] }, 260);
      el.firstElementChild?.animate({ scale: ["1", "1.14", "1"] }, { duration: 260, easing: "ease-out" });
    }
  };

  const next = useCallback(() => {
    if (index + 1 < BOARDS) {
      const nb = boards[index + 1]!;
      setTurns(nb.start.map(() => 0));
      setTaps(0);
      setWave(0);
      setLate(null);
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
              <>
                <MissSound />
                Time&apos;s up · +{r.points}
              </>
            )
          ) : phase === "flow" ? (
            <span className={s.flows}>It flows!</span>
          ) : (
            "Connect every pipe"
          )
        }
        score={sumPoints(results)}
        timer={phase === "play" ? { key: `t${index}`, ms: b.ms } : null}
      />

      <TilePaint />
      <div className={k.duo}>
        <div className={`${k.stage} ${s.stage}`} data-tone={r ? (r.solved ? "right" : "wrong") : undefined}>
          <div className={`${k.fit} ${s.fit}`}>
            <div key={`b${index}`} className={s.board} style={{ "--n": b.n } as CSSProperties} data-testid="pipes-board" data-phase={phase} data-n={b.n}>
              {masks.map((m, c) => {
                const kind: Kind = c === b.source ? "source" : b.outlets.includes(c) ? "outlet" : "pipe";
                return (
                  <button
                    key={c}
                    type="button"
                    className={s.cell}
                    data-on={lit.has(c) || undefined}
                    data-kind={kind}
                    data-need={tapsBetween(m, b.solution[c]!)}
                    data-fixed={late?.fixed.has(c) || undefined}
                    style={{ "--d": depth[c], "--w": Math.max(0, depth[c]! - wave) } as CSSProperties}
                    onClick={(e) => turn(c, 1, e.currentTarget)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      turn(c, -1, e.currentTarget);
                    }}
                    disabled={phase !== "play"}
                    aria-label={`Tile ${(c % b.n) + 1}, ${Math.floor(c / b.n) + 1}`}
                  >
                    <Tile mask={b.start[c]!} turns={turns[c] ?? 0} from={inlet(masks, depth, b.n, c)} kind={kind} />
                  </button>
                );
              })}
            </div>
          </div>
          <Bursts bursts={bursts} />
        </div>

        <div className={s.side} data-phase={phase}>
          <div className={s.facts}>
            <div className={s.fact}>
              <span className={s.big} data-testid="pipes-outlets">
                {litOutlets}/{b.outlets.length}
              </span>
              <span className={s.label}>outlets</span>
              <span className={s.lamps} aria-hidden>
                {b.outlets.map((c, i) => (
                  <i key={c} data-on={i < litOutlets || undefined} />
                ))}
              </span>
            </div>
            <div className={s.fact} data-over={taps > b.par || undefined}>
              <span className={s.big}>{taps}</span>
              <span className={s.label}>{taps === 1 ? "tap" : "taps"} · par {b.par}</span>
              <span className={s.bar} aria-hidden>
                <i style={{ transform: `scaleX(${Math.min(1, taps / b.par)})` }} />
              </span>
            </div>
          </div>
          <div className={s.foot}>
            {phase === "reveal" ? (
              <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
                {index + 1 < BOARDS ? "Next board" : "See results"} →
              </button>
            ) : (
              <p className={k.hint}>
                Tap a tile to turn it. <span className={k.keys}>Right-click turns it back.</span>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
