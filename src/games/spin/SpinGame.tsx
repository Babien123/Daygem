"use client";

import { type CSSProperties, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { Bursts, ComboMeter, useBursts } from "@/games/kit/Juice";
import { Glyph, GLYPH_HEX, SHAPE_LABEL } from "@/games/kit/memory-glyphs";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import k from "@/games/kit/Stage.module.css";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Board, CLEAN_BONUS, createBoards, type Item, type Move, MOVE_CSS, MOVE_LABEL, scoreTap, type Tap } from "./logic";
import s from "./Spin.module.css";

type Phase = "intro" | "show" | "hide" | "turn" | "ask" | "feedback" | "done";
const TURN_MS = 950;
const TURN_GAP = 350;

/** CSS for each move as the animation target; the flip turns in 3D so it reads as a flip. */
const TARGET: Record<Move, string> = { ...MOVE_CSS, flip: "perspective(1200px) rotateY(180deg)" };

function MoveIcon({ move }: { move: Move }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
      {move === "cw" && <path {...p} d="M5 12a7 7 0 1 1 2.05 4.95M5 12V7M5 12h5" transform="scale(-1 1) translate(-24 0)" />}
      {move === "ccw" && <path {...p} d="M5 12a7 7 0 1 1 2.05 4.95M5 12V7M5 12h5" />}
      {move === "half" && <path {...p} d="M4 12a8 8 0 0 1 16 0M20 12l-3-3M20 12l3-3" />}
      {move === "flip" && <path {...p} d="M12 3v18M8 7l-5 5 5 5M16 7l5 5-5 5" />}
    </svg>
  );
}

function Tiles({
  board,
  cells,
  corner,
  face,
  state,
  onTap,
  active,
}: {
  board: Board;
  cells: (Item | null)[];
  corner: number;
  face: (cell: number) => boolean;
  state?: (cell: number) => string | undefined;
  onTap?: (cell: number) => void;
  active: boolean;
}) {
  const n = board.size;
  const cr = Math.floor(corner / n);
  const cc = corner % n;
  return (
    <div className={s.grid} style={{ "--n": n } as CSSProperties}>
      <span className={s.corner} data-v={cr === 0 ? "top" : "bottom"} data-h={cc === 0 ? "left" : "right"} aria-hidden />
      {cells.map((it, c) => {
        const up = face(c);
        return (
          <button
            key={c}
            type="button"
            className={s.tile}
            data-up={up ? true : undefined}
            data-state={state?.(c)}
            data-cell={c}
            data-testid="spin-tile"
            disabled={!active}
            tabIndex={active ? 0 : -1}
            onClick={() => onTap?.(c)}
            aria-label={active ? `Tile ${Math.floor(c / n) + 1}, ${(c % n) + 1}` : undefined}
          >
            <span className={s.back} aria-hidden />
            <span className={s.front} aria-hidden>
              {it && <Glyph shape={it.shape} colour={GLYPH_HEX[it.colour]} size="64%" />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function SpinGame({ seed, onFinish }: GameViewProps) {
  const boards = useMemo(() => createBoards(seed), [seed]);
  const [bi, setBi] = useState(0);
  const [phase, setPhase] = useState<Phase>("intro");
  const [mi, setMi] = useState(0);
  const [ai, setAi] = useState(0);
  const [taps, setTaps] = useState<Tap[]>([]);
  const [bonus, setBonus] = useState(0);
  const tapsRef = useRef<Tap[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const [bursts, burst] = useBursts(6);
  const board = boards[bi]!;
  const n = board.size;
  const boardTaps = useMemo(() => {
    const before = boards.slice(0, bi).reduce((t, b) => t + b.asks.length, 0);
    return taps.slice(before, before + board.asks.length);
  }, [taps, boards, bi, board.asks.length]);
  const last = taps[taps.length - 1];

  useEffect(() => {
    gameStart.current = performance.now();
  }, []);

  useEffect(() => {
    let ms = 0;
    let go = () => {};
    if (phase === "intro") {
      ms = 1100;
      go = () => {
        sfx.flip();
        setPhase("show");
      };
    } else if (phase === "show") {
      ms = board.showMs;
      go = () => {
        sfx.flip();
        setPhase("hide");
      };
    } else if (phase === "hide") {
      ms = 650;
      go = () => {
        setMi(0);
        sfx.whoosh();
        setPhase("turn");
      };
    } else if (phase === "turn") {
      ms = TURN_MS + TURN_GAP;
      go = () => {
        if (mi + 1 < board.moves.length) {
          setMi(mi + 1);
          sfx.whoosh();
        } else {
          setAi(0);
          setPhase("ask");
        }
      };
    } else if (phase === "feedback") {
      ms = last?.right ? 650 : 1400;
      go = () => {
        if (ai + 1 < board.asks.length) {
          setAi(ai + 1);
          setPhase("ask");
          return;
        }
        if (boardTaps.every((t) => t.right)) {
          setBonus((b) => b + CLEAN_BONUS);
          sfx.solved();
          burst({ x: 50, y: 45, tone: "great", label: `All found +${CLEAN_BONUS}`, sparks: 16, spread: 90 });
        }
        setPhase("done");
      };
    } else return;
    const id = window.setTimeout(go, ms);
    return () => window.clearTimeout(id);
  }, [phase, mi, ai, board, last, boardTaps, burst]);

  const tap = useCallback(
    (cell: number) => {
      if (phase !== "ask") return;
      const ask = board.asks[ai]!;
      const t = scoreTap(board, ask, cell, streakOf(tapsRef.current, (x) => x.right));
      tapsRef.current = [...tapsRef.current, t];
      setTaps(tapsRef.current);
      if (t.right) {
        const r = Math.floor(cell / n);
        const c = cell % n;
        burst({ x: ((c + 0.5) / n) * 100, y: ((r + 0.5) / n) * 100, tone: t.multiplier >= 1.3 ? "great" : "good", sparks: 10, spread: 50 });
      }
      setPhase("feedback");
    },
    [phase, board, ai, n, burst],
  );

  const next = useCallback(() => {
    if (bi + 1 < boards.length) {
      setBi(bi + 1);
      setAi(0);
      setMi(0);
      setPhase("intro");
      scrollGameIntoView(rootRef.current);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = tapsRef.current;
    onFinish({
      score: sumPoints(all) + bonus,
      rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
      durationMs: Math.round(performance.now() - gameStart.current),
      perfect: all.every((t) => t.right),
    });
  }, [bi, boards.length, bonus, onFinish]);

  const score = sumPoints(taps) + bonus;
  const streak = streakOf(taps, (x) => x.right);
  const ask = board.asks[ai]!;
  const target = board.cells[ask]!;
  const after = phase === "ask" || phase === "feedback" || phase === "done";

  let prompt: ReactNode = "Remember the board";
  if (phase === "intro") prompt = `${board.cells.filter(Boolean).length} symbols · ${board.moves.length === 1 ? "one move" : `${board.moves.length} moves`}`;
  else if (phase === "hide") prompt = "Face down…";
  else if (phase === "turn") prompt = "Follow the board";
  else if (phase === "ask") prompt = `Find ${ai + 1} of ${board.asks.length}`;
  else if (phase === "feedback" && last)
    prompt = last.right ? (
      <PointsLine points={last.points} parts={["100 found"]} multiplier={last.multiplier} />
    ) : (
      <span className={s.bad}>
        <MissSound />
        It was here
      </span>
    );
  else if (phase === "done") prompt = boardTaps.every((t) => t.right) ? <span className={s.good}>All found +{CLEAN_BONUS}</span> : "Here's where they went";

  // Which tiles are face up after the moves: the ones already found or shown, all of them at the end.
  const shownAfter = new Set<number>();
  boardTaps.forEach((t, i) => shownAfter.add(board.map[board.asks[i]!]!));
  const afterState = (c: number) => {
    if (phase === "feedback" && last) {
      const answer = board.map[ask]!;
      if (c === answer) return last.right ? "right" : "answer";
      if (!last.right && c === last.tapped) return "wrong";
    }
    return undefined;
  };

  // The board while it turns: each move wraps the last, so the moves play one after another.
  let turning: ReactNode = (
    <Tiles board={board} cells={board.cells} corner={0} face={() => phase === "show"} active={false} />
  );
  if (phase === "turn") {
    board.moves.forEach((m, i) => {
      if (i > mi) return;
      turning = (
        <div className={s.mover} data-active={i === mi || undefined} style={{ "--to": TARGET[m], animationDuration: `${TURN_MS}ms` } as CSSProperties}>
          {turning}
        </div>
      );
    });
  }

  return (
    <div className={s.game} ref={rootRef} data-testid="spin" data-phase={phase} data-board={bi} data-target={phase === "ask" ? board.map[ask] : undefined} data-before={phase === "ask" ? ask : undefined}>
      <GameHud round={bi + 1} rounds={boards.length} label="Board" prompt={prompt} score={score} timer={phase === "show" ? { key: `s${bi}`, ms: board.showMs, tone: "accent" } : null} />
      <div className={`${k.stage} ${s.stage}`}>
        {phase === "intro" ? (
          <div className={s.card} key={`i${bi}`}>
            <span className={s.eyebrow}>Board {bi + 1}</span>
            <span className={s.big}>{board.cells.filter(Boolean).length} symbols</span>
            <span className={s.sub}>{board.moves.length === 1 ? "Then one move" : `Then ${board.moves.length} moves in a row`}</span>
          </div>
        ) : (
          <div className={s.boardWrap} key={`b${bi}`}>
            <div className={s.board} data-size={n}>
              {after ? (
                <Tiles
                  board={board}
                  cells={board.after}
                  corner={board.map[0]!}
                  face={(c) => phase === "done" || shownAfter.has(c)}
                  state={afterState}
                  onTap={tap}
                  active={phase === "ask"}
                />
              ) : (
                turning
              )}
              <Bursts bursts={bursts} />
            </div>
          </div>
        )}
      </div>

      <div className={s.panel}>
        {phase === "turn" && (
          <div className={s.moves}>
            {board.moves.map((m, i) => (
              <span key={i} className={s.move} data-on={i === mi || undefined} data-past={i < mi || undefined}>
                <MoveIcon move={m} />
                {MOVE_LABEL[m]}
              </span>
            ))}
          </div>
        )}
        {(phase === "ask" || phase === "feedback") && (
          <div className={s.find} key={`f${bi}-${ai}`}>
            <span className={s.findGlyph}>
              <Glyph shape={target.shape} colour={GLYPH_HEX[target.colour]} size={40} />
            </span>
            <span className={s.findText}>
              Where is the <b>{SHAPE_LABEL[target.shape]}</b> now?
            </span>
            <span className={s.pips} aria-hidden>
              {board.asks.map((_, i) => (
                <span key={i} data-state={i < boardTaps.length ? (boardTaps[i]!.right ? "right" : "wrong") : i === ai ? "now" : undefined} />
              ))}
            </span>
          </div>
        )}
        {phase === "done" && (
          <div className={s.after}>
            <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
            <button type="button" className={k.next} onClick={next} ref={focusNoScroll} data-testid="spin-next">
              {bi + 1 < boards.length ? "Next board" : "See results"} →
            </button>
          </div>
        )}
        {(phase === "show" || phase === "hide" || phase === "intro") && <p className={s.hint}>The purple corner turns with the board.</p>}
      </div>
    </div>
  );
}
