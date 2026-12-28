"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DuelBanner, DuelFooter, DuelPrompt, DuelTally, DuelToast, duelStyles as d, useDuelEndSound } from "@/games/kit/Duel";
import { FirstTimeTips, TipsLink, useFirstTime } from "@/games/kit/FirstTimeTips";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { Coin, type Move, Rock } from "./Coin";
import { AI, aiMove, type Board, count, createSetup, flipsFor, isOver, legalMoves, N, play, ROCK, scoreGame, type Side, xy, YOU } from "./logic";
import { TURNCOAT_TIPS } from "./tips";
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
  const [bursts, burst] = useBursts();
  const start = useRef(0);
  const finished = useRef(false);

  useEffect(() => {
    start.current = performance.now();
  }, []);

  const over = isOver(board);
  const yourMoves = useMemo(() => (turn === YOU && !over ? legalMoves(board, YOU) : []), [board, turn, over]);
  const c = count(board);
  const outcome = over ? scoreGame(board) : null;
  useDuelEndSound(outcome?.result);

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
    const [x, y] = xy(i);
    burst({ x: ((x + 0.5) / N) * 100, y: ((y + 0.5) / N) * 100, tone: r.flipped.length > 3 ? "great" : "good", sparks: 6 + r.flipped.length * 2, spread: 46 + r.flipped.length * 6, label: `+${r.flipped.length}` });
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
  /** A turned disc rolls away from the one that trapped it, the nearest first. */
  const moveOf = (i: number): Move | undefined => {
    if (!shownLast) return undefined;
    if (shownLast.at === i) return { kind: "drop" };
    if (!shownLast.flipped.includes(i)) return undefined;
    const [ax, ay] = xy(shownLast.at);
    const [x, y] = xy(i);
    return { kind: "flip", from: [Math.sign(x - ax), Math.sign(y - ay)], delay: Math.max(Math.abs(ax - x), Math.abs(ay - y)) * 70 + 90 };
  };

  const verdict = outcome && (outcome.result === "win" ? `You win ${c.you}–${c.ai}` : outcome.result === "draw" ? `Draw ${c.you}–${c.ai}` : `Computer wins ${c.ai}–${c.you}`);

  return (
    <div className={d.game}>
      {tips && <FirstTimeTips tips={TURNCOAT_TIPS} onClose={() => setTips(false)} />}
      <GameHud round={moves} label="Moves" prompt={<DuelPrompt over={over} result={outcome?.result} text={verdict ?? undefined} turn={turn === YOU ? "you" : "ai"} />} score={scoreGame(board).points} />
      <DuelTally you={c.you} ai={c.ai} turn={over ? "over" : turn === YOU ? "you" : "ai"} youMark={<Coin side="you" className={s.mark} />} aiMark={<Coin side="ai" className={s.mark} />} bar={c.you + c.ai ? c.you / (c.you + c.ai) : 0.5} />

      <div className={d.boardWrap}>
        <div className={s.board} data-testid="turncoat-board" data-replay={rp !== null || undefined} data-turn={over ? "over" : turn === YOU ? "you" : "ai"} data-result={rp === null ? outcome?.result : undefined} onPointerLeave={() => setHover(null)}>
          <div className={s.field}>
            {view.map((cell, i) => {
              const legal = yourMoves.includes(i);
              const move = moveOf(i);
              const [x, y] = xy(i);
              return (
                <button
                  key={i}
                  type="button"
                  className={s.cell}
                  data-cell={i}
                  data-alt={(x + y) % 2 || undefined}
                  data-legal={legal || undefined}
                  data-owner={cell === YOU ? "you" : cell === AI ? "ai" : cell === ROCK ? "rock" : undefined}
                  data-will-flip={preview.includes(i) || undefined}
                  data-moved={move?.kind}
                  style={{ "--i": x + y } as React.CSSProperties}
                  disabled={!legal}
                  onPointerEnter={() => legal && setHover(i)}
                  onFocus={() => legal && setHover(i)}
                  onClick={() => place(i)}
                  aria-label={cell === ROCK ? "Rock" : cell === YOU ? "Your disc" : cell === AI ? "Computer disc" : legal ? `Play here, flips ${flipsFor(board, i, YOU).length}` : "Empty"}
                >
                  {cell === ROCK && <Rock />}
                  {(cell === YOU || cell === AI) && <Coin key={`${i}-${cell}`} side={cell === YOU ? "you" : "ai"} move={move} />}
                  {shownLast?.at === i && <span className={s.lastMark} />}
                  {legal && hover !== i && <span className={s.dot} />}
                  {legal && hover === i && (
                    <>
                      <Coin side="you" className={s.ghost} />
                      <span className={s.gain}>+{flipsFor(board, i, YOU).length}</span>
                    </>
                  )}
                </button>
              );
            })}
            <Bursts bursts={bursts} />
          </div>
        </div>
        <DuelToast note={note} />
        <DuelBanner result={rp === null ? outcome?.result : null} sub={outcome ? `${c.you} ${c.you === 1 ? "disc" : "discs"} against ${c.ai}` : undefined} />
      </div>

      <DuelFooter
        over={over}
        onFinish={finish}
        hint="Corners can never be flipped. Rocks block lines like the board's edge."
        summary={outcome && (outcome.result === "win" ? `600 for the win + ${40 * (c.you - c.ai)} for the ${c.you - c.ai}-disc margin` : outcome.result === "draw" ? "400 for a draw" : `15 per disc you held (${c.you})`)}
        extra={
          <button type="button" className={`${d.ghostBtn} ${s.replay}`} onClick={() => setRp(rp === null ? -1 : null)} aria-label={rp === null ? "Watch the replay" : `Stop the replay, move ${rp + 1} of ${hist.length}`} data-testid="turncoat-replay">
            {rp === null ? "↺ Replay" : `■ Move ${rp + 1} / ${hist.length}`}
          </button>
        }
      />
      <div className={d.tipsRow}>
        <TipsLink onOpen={() => setTips(true)} />
      </div>
    </div>
  );
}
