"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FirstTimeTips, TipsLink, useFirstTime } from "@/games/kit/FirstTimeTips";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import type { GameViewProps } from "@/platform/types";
import { AI, aiMove, type Board, count, createSetup, flipsFor, isOver, legalMoves, N, play, ROCK, scoreGame, type Side, xy, YOU } from "./logic";
import { TURNCOAT_TIPS } from "./tips";
import { sfx } from "@/platform/sfx";
import s from "./Turncoat.module.css";

const AI_DELAY = 700;

export function TurncoatGame({ seed, onFinish }: GameViewProps) {
  const [tips, setTips] = useFirstTime("turncoat");
  const setup = useMemo(() => createSetup(seed), [seed]);
  const [board, setBoard] = useState<Board>(setup.board);
  const [turn, setTurn] = useState<Side>(YOU);
  const [last, setLast] = useState<{ at: number; by: Side; flipped: number[] } | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [note, setNote] = useState<{ n: number; text: string } | null>(null);
  const [moves, setMoves] = useState(0);
  const [hist, setHist] = useState<{ board: Board; at: number; by: Side; flipped: number[] }[]>([]);
  /** Replay position: null = live board, -1 = opening position, k = after move k. */
  const [rp, setRp] = useState<number | null>(null);
  const start = useRef(0);
  const finished = useRef(false);

  useEffect(() => {
    start.current = performance.now();
  }, []);

  const over = isOver(board);
  const yourMoves = useMemo(() => (turn === YOU && !over ? legalMoves(board, YOU) : []), [board, turn, over]);
  const c = count(board);
  const outcome = over ? scoreGame(board) : null;
  // The board is decided: a fanfare, a shrug or a low note.
  const endResult = over ? outcome?.result : null;
  useEffect(() => {
    if (!endResult) return;
    const id = window.setTimeout(() => (endResult === "win" ? sfx.solved() : endResult === "draw" ? sfx.near() : sfx.wrong()), 500);
    return () => window.clearTimeout(id);
  }, [endResult]);

  /** A knock for the stone, then a quick flick per captured stone (capped so big turns stay pleasant). */
  const flipSounds = (n: number) => {
    sfx.place();
    for (let k = 0; k < Math.min(n, 5); k++) window.setTimeout(() => sfx.flip(), 110 + k * 70);
  };

  /** After a move by `by`, decide who plays next (a side with no move passes). */
  const advance = useCallback((next: Board, by: Side) => {
    const opp = by === YOU ? AI : YOU;
    if (legalMoves(next, opp).length) return setTurn(opp);
    if (legalMoves(next, by).length) {
      setNote({ n: performance.now(), text: opp === YOU ? "You have no move. The computer goes again." : "The computer has no move. Go again." });
      return setTurn(by);
    }
    setTurn(opp);
  }, []);

  const place = (i: number) => {
    if (turn !== YOU || over || !flipsFor(board, i, YOU).length) return;
    const r = play(board, i, YOU);
    setBoard(r.board);
    setLast({ at: i, by: YOU, flipped: r.flipped });
    flipSounds(r.flipped.length);
    setHist((h) => [...h, { board: r.board, at: i, by: YOU, flipped: r.flipped }]);
    setHover(null);
    setMoves((m) => m + 1);
    advance(r.board, YOU);
  };

  // The computer's turn.
  useEffect(() => {
    if (turn !== AI || over) return;
    const id = window.setTimeout(() => {
      const m = aiMove(board, setup.aiSeed);
      if (m === null) return;
      const r = play(board, m, AI);
      setBoard(r.board);
      setLast({ at: m, by: AI, flipped: r.flipped });
      flipSounds(r.flipped.length);
      setHist((h) => [...h, { board: r.board, at: m, by: AI, flipped: r.flipped }]);
      advance(r.board, AI);
    }, AI_DELAY);
    return () => window.clearTimeout(id);
  }, [turn, over, board, setup.aiSeed, advance]);

  useEffect(() => {
    if (rp === null) return;
    const id = window.setTimeout(() => setRp(rp + 1 < hist.length ? rp + 1 : null), rp < 0 ? 700 : 520);
    return () => window.clearTimeout(id);
  }, [rp, hist.length]);
  const view = rp === null ? board : rp < 0 ? setup.board : hist[rp]!.board;
  const shownLast = rp === null ? last : rp < 0 ? null : hist[rp]!;

  const finish = () => {
    if (finished.current || !outcome) return;
    finished.current = true;
    onFinish({ score: outcome.points, rounds: [{ quality: outcome.quality, points: outcome.points }], durationMs: Math.round(performance.now() - start.current) });
  };

  const preview = hover !== null && turn === YOU && !over ? flipsFor(board, hover, YOU) : [];
  const delayOf = (i: number) => {
    if (!shownLast) return 0;
    const [ax, ay] = xy(shownLast.at);
    const [x, y] = xy(i);
    return Math.max(Math.abs(ax - x), Math.abs(ay - y)) * 70 + 90;
  };

  const prompt = over ? (
    <span className={s[`res_${outcome!.result}`]}>{outcome!.result === "win" ? `You win ${c.you}–${c.ai}` : outcome!.result === "draw" ? `Draw ${c.you}–${c.ai}` : `Computer wins ${c.ai}–${c.you}`}</span>
  ) : turn === YOU ? (
    "Your move"
  ) : (
    <span className={s.thinking}>Computer is thinking</span>
  );

  const youShare = c.you + c.ai ? (c.you / (c.you + c.ai)) * 100 : 50;

  return (
    <div className={s.game}>
      {tips && <FirstTimeTips tips={TURNCOAT_TIPS} onClose={() => setTips(false)} />}
      <GameHud round={moves} label="Moves" prompt={prompt} score={scoreGame(board).points} timer={null} />

      <div className={s.tally} aria-label={`You ${c.you}, computer ${c.ai}`}>
        <span className={s.side} data-active={(turn === YOU && !over) || undefined}>
          <span className={s.mini} data-side="you" />
          You <b className="num" data-testid="you-count">{c.you}</b>
        </span>
        <span className={s.bar} aria-hidden>
          <span className={s.barYou} style={{ width: `${youShare}%` }} />
        </span>
        <span className={`${s.side} ${s.sideRight}`} data-active={(turn === AI && !over) || undefined}>
          <b className="num" data-testid="ai-count">{c.ai}</b> Computer
          <span className={s.mini} data-side="ai" />
        </span>
      </div>

      <div className={s.boardWrap}>
        <div className={s.board} data-testid="turncoat-board" data-replay={rp !== null || undefined} data-turn={over ? "over" : turn === YOU ? "you" : "ai"} style={{ gridTemplateColumns: `repeat(${N}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${N}, minmax(0, 1fr))` }} onPointerLeave={() => setHover(null)}>
          {view.map((cell, i) => {
            const legal = yourMoves.includes(i);
            const flipped = shownLast?.flipped.includes(i);
            return (
              <button
                key={i}
                type="button"
                className={s.cell}
                data-cell={i}
                data-legal={legal || undefined}
                data-owner={cell === YOU ? "you" : cell === AI ? "ai" : cell === ROCK ? "rock" : undefined}
                data-will-flip={preview.includes(i) || undefined}
                disabled={!legal}
                onPointerEnter={() => legal && setHover(i)}
                onFocus={() => legal && setHover(i)}
                onClick={() => place(i)}
                aria-label={cell === ROCK ? "Rock" : cell === YOU ? "Your disc" : cell === AI ? "Computer disc" : legal ? `Play here, flips ${flipsFor(board, i, YOU).length}` : "Empty"}
              >
                {cell === ROCK && <span className={s.rock} />}
                {(cell === YOU || cell === AI) && (
                  <span
                    key={`${i}-${cell}`}
                    className={s.disc}
                    data-side={cell === YOU ? "you" : "ai"}
                    data-anim={shownLast?.at === i ? "drop" : flipped ? "flip" : undefined}
                    style={flipped ? { animationDelay: `${delayOf(i)}ms` } : undefined}
                  />
                )}
                {shownLast?.at === i && <span className={s.lastMark} data-by={shownLast.by === YOU ? "you" : "ai"} />}
                {legal && hover !== i && <span className={s.dot} />}
                {legal && hover === i && (
                  <>
                    <span className={s.ghost} />
                    <span className={s.gain}>+{flipsFor(board, i, YOU).length}</span>
                  </>
                )}
              </button>
            );
          })}
        </div>
        {note && (
          <span key={note.n} className={s.toast} role="status">
            {note.text}
          </span>
        )}
      </div>

      <div className={s.footer}>
        {over ? (
          <>
            <span className={s.hint}>
              {outcome!.result === "win" ? `600 for the win + ${40 * (c.you - c.ai)} for the ${c.you - c.ai}-disc margin` : outcome!.result === "draw" ? "400 for a draw" : `15 per disc you held (${c.you})`}
            </span>
            <span className={s.endBtns}>
              <button type="button" className={s.ghostBtn} onClick={() => setRp(rp === null ? -1 : null)} data-testid="turncoat-replay">
                {rp === null ? "↺ Watch replay" : `Move ${rp + 1} / ${hist.length} · Stop`}
              </button>
              <button type="button" className={s.next} onClick={finish} ref={focusNoScroll}>
                See results →
              </button>
            </span>
          </>
        ) : (
          <span className={s.hint}>Corners can never be flipped. Rocks block lines like the board&apos;s edge.</span>
        )}
      </div>
      <div className={s.tipsRow}>
        <TipsLink onOpen={() => setTips(true)} />
      </div>
    </div>
  );
}
