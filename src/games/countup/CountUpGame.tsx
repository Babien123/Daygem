"use client";

import { type CSSProperties, Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type HueId, paint } from "@/components/play/palette";
import { GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { FloatText, Sparks } from "@/games/kit/ReactionFx";
import { compactRounds } from "@/games/kit/reaction-kit";
import { comboMultiplier, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { boardBonus, createBoards, layoutAt, scoreTap, SPECS, type Tap } from "./logic";
import s from "./CountUp.module.css";
import { Hive } from "./Hive";

type Phase = "intro" | "play" | "clear" | "over";
/** The loud board: a tile's colour means nothing there, and that is the point. Teal stays out: it marks what you have found. */
const LOUD: readonly HueId[] = ["ruby", "blue", "amber", "violet"];
/** The trail runs over this many of the last numbers you found. More would lie over the ones you still look for. */
const TRAIL = 3;
const INTRO_MS = 1100;
const CLEAR_MS = 1500;

interface Fx {
  id: number;
  x: number;
  y: number;
  ok: boolean;
  text: string;
}

export function CountUpGame({ seed, onFinish }: GameViewProps) {
  const boards = useMemo(() => createBoards(seed), [seed]);
  const [bi, setBi] = useState(0);
  const [found, setFound] = useState(0);
  const [phase, setPhase] = useState<Phase>("intro");
  const [rounds, setRounds] = useState<(Tap | RoundOutcome)[]>([]);
  const roundsRef = useRef<(Tap | RoundOutcome)[]>([]);
  const [wrong, setWrong] = useState<{ n: number; k: number } | null>(null);
  const [fx, setFx] = useState<Fx[]>([]);
  const [clearInfo, setClearInfo] = useState<{ ms: number; clean: boolean; bonus: number } | null>(null);
  const [clock, setClock] = useState(0);
  const fxId = useRef(0);
  const streak = useRef(0);
  const mistakes = useRef(0);
  const lastAt = useRef(0);
  const boardStart = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const board = boards[bi]!;
  const layout = layoutAt(board, found);

  const push = (r: Tap | RoundOutcome) => {
    roundsRef.current = [...roundsRef.current, r];
    setRounds(roundsRef.current);
  };

  useEffect(() => {
    scrollGameIntoView(rootRef.current);
    gameStart.current = performance.now();
  }, []);

  // Board intro, then play; after a clear, the next board or the end.
  useEffect(() => {
    if (phase === "intro") {
      sfx.whoosh();
      const id = window.setTimeout(() => {
        boardStart.current = lastAt.current = performance.now();
        mistakes.current = 0;
        setPhase("play");
      }, INTRO_MS);
      return () => window.clearTimeout(id);
    }
    if (phase === "clear") {
      const id = window.setTimeout(() => {
        if (bi + 1 < boards.length) {
          setBi(bi + 1);
          setFound(0);
          setFx([]);
          setPhase("intro");
        } else setPhase("over");
      }, CLEAR_MS);
      return () => window.clearTimeout(id);
    }
    if (phase === "over" && !finished.current) {
      finished.current = true;
      const all = roundsRef.current;
      onFinish({ score: sumPoints(all), rounds: compactRounds(all), durationMs: Math.round(performance.now() - gameStart.current) });
    }
  }, [phase, bi, boards.length, onFinish]);

  // A running stopwatch for the board.
  useEffect(() => {
    if (phase !== "play") return;
    const id = window.setInterval(() => setClock(performance.now() - boardStart.current), 100);
    return () => window.clearInterval(id);
  }, [phase]);

  const tap = useCallback(
    (n: number, pos: number) => {
      if (phase !== "play") return;
      const x = ((pos % board.size) + 0.5) * (100 / board.size);
      const y = (Math.floor(pos / board.size) + 0.5) * (100 / board.size);
      const id = ++fxId.current;
      if (n !== found + 1) {
        if (n <= found) return; // already found: ignore
        streak.current = 0;
        mistakes.current += 1;
        push(scoreTap(false, 0, 0));
        setWrong({ n, k: id });
        setFx((l) => [...l.slice(-5), { id, x, y, ok: false, text: `find ${found + 1}` }]);
        sfx.wrong();
        return;
      }
      const now = performance.now();
      const t = scoreTap(true, now - lastAt.current, streak.current);
      lastAt.current = now;
      streak.current += 1;
      push(t);
      // A tile that is dealt again plays its animations again: without this the last wrong one came back red.
      setWrong(null);
      setFx((l) => [...l.slice(-5), { id, x, y, ok: true, text: `+${t.points}` }]);
      sfx.hit(Math.min(5, Math.floor(streak.current / 3)));
      if (found + 1 >= board.count) {
        const bonus = boardBonus(mistakes.current);
        push({ points: bonus, quality: mistakes.current === 0 ? 1 : 0.5 });
        setClearInfo({ ms: now - boardStart.current, clean: mistakes.current === 0, bonus });
        setFound(found + 1);
        setPhase("clear");
        window.setTimeout(() => sfx.solved(), 120);
        return;
      }
      setFound(found + 1);
    },
    [phase, board, found],
  );

  const next = found + 1;
  /** The middle of a number's tile, in % of the board. */
  const spot = (n: number) => {
    const pos = layout.indexOf(n);
    return { x: ((pos % board.size) + 0.5) * (100 / board.size), y: (Math.floor(pos / board.size) + 0.5) * (100 / board.size) };
  };
  const trail = board.style === "shuffle" ? [] : Array.from({ length: Math.min(TRAIL, Math.max(0, found - 1)) }, (_, n) => found - n);
  const prompt =
    phase === "intro" ? (
      "Get ready"
    ) : phase === "play" ? (
      <span className={s.find}>
        Find
        <b className={`${k.tile} num`} data-tone="hero" key={next}>
          {next}
        </b>
      </span>
    ) : phase === "clear" ? (
      "Board clear!"
    ) : (
      "Done"
    );

  return (
    <div className={s.game} ref={rootRef}>
      <GameHud round={bi + 1} rounds={SPECS.length} label="Board" prompt={prompt} score={sumPoints(rounds)} />
      <div className={`${k.stage} ${s.home}`}>
        <Hive />
        <div className={`${k.fit} ${s.room}`}>
          <div className={`${k.stage} ${s.board}`}>
            <div
              className={s.grid}
              key={board.style === "shuffle" ? `${bi}-${found}` : bi}
              data-testid="countup-board"
              data-board={bi}
              data-next={next}
              data-phase={phase}
              data-style={board.style}
              data-size={board.size}
              style={{ "--n": board.size } as CSSProperties}
            >
              {/* The holes in the tray, then the trail over them, then the tiles: the trail never lies over a number you still look for. */}
              <span className={s.holes} aria-hidden>
                {layout.map((n) => (
                  <i key={n} />
                ))}
              </span>
              {trail.length > 0 && (
                <svg className={s.trail} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
                  {trail.map((n, age) => {
                    const from = spot(n - 1);
                    const to = spot(n);
                    return <line key={n} x1={from.x} y1={from.y} x2={to.x} y2={to.y} opacity={1 - age * 0.3} vectorEffect="non-scaling-stroke" />;
                  })}
                </svg>
              )}
              {layout.map((n, pos) => {
                const c = board.cells[n - 1]!;
                const done = n <= found;
                const loud = board.style === "noisy";
                return (
                  <button
                    key={n}
                    type="button"
                    className={s.cell}
                    data-n={n}
                    data-done={done || undefined}
                    data-wrong={wrong?.n === n ? wrong.k : undefined}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      tap(n, pos);
                    }}
                    disabled={phase !== "play"}
                    style={{ "--d": `${(pos % 7) * 26 + Math.floor(pos / board.size) * 34}ms` } as CSSProperties}
                  >
                    <span className={`${k.tile} ${s.tile}`} key={wrong?.n === n ? `w${wrong.k}` : "t"} data-tone={done ? "hero" : undefined} style={done ? undefined : paint(loud ? LOUD[c.ink]! : "amber")}>
                      <span className={`${s.num} num`} style={loud && !done ? { transform: `scale(${c.scale}) rotate(${c.tilt}deg)` } : undefined}>
                        {n}
                      </span>
                    </span>
                  </button>
                );
              })}
              {fx.map((f) => (
                <Fragment key={f.id}>
                  {f.ok && <Sparks x={f.x} y={f.y} color="#5cffe6" count={10} spread={62} />}
                  <FloatText x={f.x} y={Math.max(15, f.y - 38 / board.size)} text={f.text} tone={f.ok ? "gold" : "bad"} />
                </Fragment>
              ))}
            </div>
            {phase === "intro" && (
              <div className={s.banner} key={`i${bi}`}>
                <small>
                  Board {bi + 1} of {SPECS.length}
                </small>
                1 to {board.count}
                <small>{board.style === "noisy" ? "Ignore the colours" : board.style === "shuffle" ? "It reshuffles after every tap" : "Tap them in order"}</small>
              </div>
            )}
            {phase === "clear" && clearInfo && (
              <div className={s.banner} data-clean={clearInfo.clean || undefined} key={`c${bi}`}>
                <span className="num">{(clearInfo.ms / 1000).toFixed(1)} s</span>
                <small>{clearInfo.clean ? `Clean board · +${clearInfo.bonus}` : `Cleared · +${clearInfo.bonus}`}</small>
              </div>
            )}
          </div>
        </div>
      </div>
      <div className={s.status}>
        <span className={`${k.chip} ${s.clock}`}>
          <b>{phase === "play" ? (clock / 1000).toFixed(1) : clearInfo && phase !== "intro" ? (clearInfo.ms / 1000).toFixed(1) : "0.0"}</b> s
        </span>
        <span className={s.progress} aria-hidden>
          <span style={{ transform: `scaleX(${found / board.count})` }} />
        </span>
        <span className={k.chip} data-on={streak.current >= 3 || undefined}>
          {streak.current >= 3 ? (
            <b className={s.combo} key={streak.current}>
              ×{comboMultiplier(streak.current).toFixed(1)}
            </b>
          ) : (
            <b>
              {found}/{board.count}
            </b>
          )}
        </span>
      </div>
    </div>
  );
}
