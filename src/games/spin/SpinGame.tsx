"use client";

import { type CSSProperties, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import beside from "@/games/headcount/beside.module.css";
import { focusNoScroll, GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { Bursts, ComboMeter, useBursts } from "@/games/kit/Juice";
import { SHAPE_LABEL } from "@/games/kit/memory-glyphs";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import k from "@/games/kit/Stage.module.css";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import { BigTitle, Toy } from "@/games/pairs/toys";
import toys from "@/games/pairs/toys.module.css";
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
  return (
    <svg viewBox="0 0 24 24" className={s.icon} aria-hidden>
      {move === "cw" && <path d="M5 12a7 7 0 1 1 2.05 4.95M5 12V7M5 12h5" transform="scale(-1 1) translate(-24 0)" />}
      {move === "ccw" && <path d="M5 12a7 7 0 1 1 2.05 4.95M5 12V7M5 12h5" />}
      {move === "half" && <path d="M4 12a8 8 0 0 1 16 0M20 12l-3-3M20 12l3-3" />}
      {move === "flip" && <path d="M12 3v18M8 7l-5 5 5 5M16 7l5 5-5 5" />}
    </svg>
  );
}

/** The pink corner: the one thing on the board that tells which way up it is. */
function Corner({ className, v, h }: { className?: string; v?: "top" | "bottom"; h?: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" className={className} data-v={v} data-h={h} aria-hidden>
      <path d="M4 20 V13 Q4 4 13 4 H20" fill="none" stroke="#ff5cb6" strokeWidth="5.4" strokeLinecap="round" />
    </svg>
  );
}

/** Arrows round the board that sweep along with the move. */
function Sweep({ move }: { move: Move }) {
  return (
    <div className={s.sweep} aria-hidden>
      <svg viewBox="-100 -100 200 200" data-move={move} style={{ animationDuration: `${TURN_MS}ms` }}>
        {move === "flip" ? (
          <>
            <path d="M0 -96 V96" strokeDasharray="1 9" />
            <path className={s.left} d="M-78 -14 L-92 0 L-78 14 M-92 0 H-66" />
            <path className={s.right} d="M78 -14 L92 0 L78 14 M92 0 H66" />
          </>
        ) : (
          <g transform={move === "ccw" ? "scale(-1 1)" : undefined}>
            {[0, 180].map((a) => (
              <path key={a} transform={`rotate(${a})`} d="M-36 -86 A93 93 0 0 1 82 -44 M85 -62 L82 -44 L65 -50" />
            ))}
          </g>
        )}
      </svg>
    </div>
  );
}

interface TilesProps {
  board: Board;
  cells: (Item | null)[];
  face: (cell: number) => boolean;
  state?: (cell: number) => string | undefined;
  onTap?: (cell: number) => void;
  active: boolean;
  /** Turn over one after the other instead of all at once. */
  wave?: boolean;
}

function Tiles({ board, cells, face, state, onTap, active, wave }: TilesProps) {
  const n = board.size;
  return (
    <div className={s.grid} style={{ "--n": n } as CSSProperties}>
      {cells.map((it, c) => (
        <button
          key={c}
          type="button"
          className={s.tile}
          data-up={face(c) ? true : undefined}
          data-state={state?.(c)}
          data-cell={c}
          data-testid="spin-tile"
          disabled={!active}
          tabIndex={active ? 0 : -1}
          onClick={() => onTap?.(c)}
          aria-label={active ? `Tile ${Math.floor(c / n) + 1}, ${(c % n) + 1}` : undefined}
          style={{ "--d": wave ? `${(Math.floor(c / n) + (c % n)) * 30}ms` : "0ms" } as CSSProperties}
        >
          <span className={s.back} aria-hidden />
          <span className={`${toys.cream} ${s.front}`} aria-hidden>
            {it && <Toy shape={it.shape} colour={it.colour} className={s.toy} />}
          </span>
        </button>
      ))}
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
          burst({ x: 50, y: 50, tone: "great", sparks: 18, spread: 170 });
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

  const clean = boardTaps.every((x) => x.right);

  let prompt: ReactNode = "Remember the board";
  if (phase === "intro") prompt = `Board ${bi + 1}`;
  else if (phase === "hide") prompt = "Face down…";
  else if (phase === "turn") prompt = "Follow the board";
  else if (phase === "ask" || phase === "feedback") prompt = `Find ${ai + 1} of ${board.asks.length}`;
  else if (phase === "done") prompt = clean ? <span className={s.won}>All found +{CLEAN_BONUS}</span> : "Here's where they went";

  // Which tiles are face up after the moves: the ones already found or shown, all of them at the end.
  const shownAfter = new Set<number>();
  boardTaps.forEach((_, i) => shownAfter.add(board.map[board.asks[i]!]!));
  const afterState = (c: number) => {
    if (phase === "feedback" && last) {
      const answer = board.map[ask]!;
      if (c === answer) return last.right ? "right" : "answer";
      if (!last.right && c === last.tapped) return "wrong";
    }
    return undefined;
  };

  // While it turns, each move wraps the last, so they play one after another. The key makes every new move start.
  const turned = (content: ReactNode) =>
    phase !== "turn"
      ? content
      : board.moves.slice(0, mi + 1).reduce<ReactNode>(
          (inner, m, i) => (
            <div key={i} className={s.mover} data-active={i === mi || undefined} style={{ "--to": TARGET[m], animationDuration: `${TURN_MS}ms` } as CSSProperties}>
              {inner}
            </div>
          ),
          content,
        );
  const corner = after ? board.map[0]! : 0;
  const symbols = board.cells.filter(Boolean).length;

  return (
    <div className={s.game} ref={rootRef} data-testid="spin" data-phase={phase} data-board={bi} data-target={phase === "ask" ? board.map[ask] : undefined} data-before={phase === "ask" ? ask : undefined}>
      <GameHud round={bi + 1} rounds={boards.length} label="Board" prompt={prompt} score={score} timer={phase === "show" ? { key: `s${bi}`, ms: board.showMs, tone: "accent" } : null} />
      <div className={k.duo}>
        <div className={k.fit}>
          <div className={s.arena}>
            {phase === "turn" && <Sweep key={mi} move={board.moves[mi]!} />}
            {/*
             * The board is four layers that turn together. Two of them lie a little lower on the screen, so the
             * board and its tiles keep their thick edge at the bottom however far they have turned.
             */}
            <div className={s.lift} key={`b${bi}`} data-phase={phase} data-up={phase === "turn" || undefined}>
              <div className={s.layer} data-l="foot">{turned(<div className={s.slab} />)}</div>
              <div className={s.layer} data-l="slab">
                {turned(
                  <div className={s.slab}>
                    <Corner className={s.corner} v={corner < n ? "top" : "bottom"} h={corner % n === 0 ? "left" : "right"} />
                  </div>,
                )}
              </div>
              <div className={s.layer} data-l="edge">
                {turned(
                  <div className={s.grid} style={{ "--n": n } as CSSProperties}>
                    {board.cells.map((_, c) => (
                      <span key={c} className={s.edge} />
                    ))}
                  </div>,
                )}
              </div>
              <div className={s.layer} data-l="face">
                {after ? (
                  <Tiles board={board} cells={board.after} face={(c) => phase === "done" || shownAfter.has(c)} state={afterState} onTap={tap} active={phase === "ask"} wave={phase === "done"} />
                ) : (
                  turned(<Tiles board={board} cells={board.cells} face={() => phase === "show"} active={false} wave />)
                )}
              </div>
            </div>
            {phase === "intro" && (
              <BigTitle key={`i${bi}`} ms={1100} sub={board.moves.length === 1 ? "Then one move" : `Then ${board.moves.length} moves in a row`}>
                {symbols} symbols
              </BigTitle>
            )}
            <Bursts bursts={bursts} />
          </div>
        </div>

        <div className={`${s.side} ${beside.large}`}>
          {phase === "turn" ? (
            <div className={s.moves}>
              {board.moves.map((m, i) => (
                <span key={i} className={s.move} data-on={i === mi || undefined} data-past={i < mi || undefined}>
                  <MoveIcon move={m} />
                  {MOVE_LABEL[m]}
                </span>
              ))}
            </div>
          ) : phase === "ask" || phase === "feedback" ? (
            <>
              <div className={s.find} key={`f${bi}-${ai}`}>
                <span className={`${toys.cream} ${s.findCard}`}>
                  <Toy shape={target.shape} colour={target.colour} className={s.toy} />
                </span>
                <span className={s.findText}>
                  <span>
                    Where is the <b>{SHAPE_LABEL[target.shape]}</b> now?
                  </span>
                  <span className={s.pips} aria-hidden>
                    {board.asks.map((_, i) => (
                      <span key={i} data-state={i < boardTaps.length ? (boardTaps[i]!.right ? "right" : "wrong") : i === ai ? "now" : undefined} />
                    ))}
                  </span>
                </span>
              </div>
              <div className={k.foot}>
                {phase === "feedback" && last && (last.right ? <PointsLine points={last.points} parts={["100 found"]} multiplier={last.multiplier} /> : <Miss>It was here</Miss>)}
              </div>
            </>
          ) : phase === "done" ? (
            <>
              <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
              <button type="button" className={k.next} onClick={next} ref={focusNoScroll} data-testid="spin-next">
                {bi + 1 < boards.length ? "Next board" : "See results"} →
              </button>
            </>
          ) : (
            <p className={`${k.hint} ${beside.hint} ${s.tip}`}>
              <Corner className={s.tipCorner} />
              The pink corner turns with the board.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
