"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FirstTimeTips, TipsLink, useFirstTime } from "@/games/kit/FirstTimeTips";
import { GameHud } from "@/games/kit/GameHud";
import { DuelBanner, DuelFooter, DuelPrompt, DuelTally, duelStyles as d, useAiTurn, useDuelEndSound } from "@/games/kit/Duel";
import type { GameViewProps } from "@/platform/types";
import { AI, aiMove, apply, type Board, createSetup, type Move, movesFor, N, ROCK, scoreGame, type Side, winner, xy, YOU } from "./logic";
import { BREACH_TIPS } from "./tips";
import { sfx } from "@/platform/sfx";
import s from "./Breach.module.css";

interface Dying {
  id: number;
  at: number;
  side: Side;
}

export function BreachGame({ seed, onFinish }: GameViewProps) {
  const [tips, setTips] = useFirstTime("breach");
  const setup = useMemo(() => createSetup(seed), [seed]);
  const [board, setBoard] = useState<Board>(setup.board);
  const [ids, setIds] = useState<(number | null)[]>(() => setup.board.map((v, i) => (v === YOU || v === AI ? i : null)));
  const [turn, setTurn] = useState<Side>(YOU);
  const [sel, setSel] = useState<number | null>(null);
  const [last, setLast] = useState<Move | null>(null);
  const [dying, setDying] = useState<Dying[]>([]);
  const [moves, setMoves] = useState(0);
  const start = useRef(0);
  const finished = useRef(false);

  useEffect(() => {
    start.current = performance.now();
  }, []);

  const win = winner(board, turn);
  const over = win !== 0;
  const outcome = scoreGame(board, turn);
  useDuelEndSound(over ? outcome.result : null);
  const mine = useMemo(() => (turn === YOU && !over ? movesFor(board, YOU) : []), [board, turn, over]);
  const targets = sel === null ? [] : mine.filter((m) => m.from === sel);

  const doMove = useCallback(
    (m: Move, by: Side) => {
      if (m.capture) {
        const id = ids[m.to];
        if (id !== null && id !== undefined) setDying((dd) => [...dd, { id, at: m.to, side: board[m.to] as Side }]);
        if (by === YOU) sfx.hit(2);
        else sfx.back();
      } else sfx.place();
      setIds((cur) => {
        const n = cur.slice();
        n[m.to] = n[m.from]!;
        n[m.from] = null;
        return n;
      });
      setBoard(apply(board, m));
      setLast(m);
      setSel(null);
      setTurn(by === YOU ? AI : YOU);
    },
    [board, ids],
  );

  const tap = (i: number) => {
    if (turn !== YOU || over) return;
    const t = targets.find((m) => m.to === i);
    if (t) {
      setMoves((k) => k + 1);
      return doMove(t, YOU);
    }
    if (board[i] === YOU && mine.some((m) => m.from === i)) {
      sfx.select();
      setSel(sel === i ? null : i);
    } else setSel(null);
  };

  useAiTurn(turn === AI && !over, () => doMove(aiMove(board, setup.seed), AI), 600, board);

  useEffect(() => {
    if (!dying.length) return;
    const id = window.setTimeout(() => setDying([]), 450);
    return () => window.clearTimeout(id);
  }, [dying]);

  const finish = useCallback(() => {
    if (finished.current || !over) return;
    finished.current = true;
    onFinish({ score: outcome.points, rounds: [{ quality: outcome.quality, points: outcome.points }], durationMs: Math.round(performance.now() - start.current) });
  }, [over, outcome.points, outcome.quality, onFinish]);

  const pieces: { id: number; at: number; side: Side }[] = [];
  board.forEach((v, i) => {
    if ((v === YOU || v === AI) && ids[i] !== null) pieces.push({ id: ids[i]!, at: i, side: v });
  });
  pieces.sort((a, b) => a.id - b.id);
  const movable = new Set(mine.map((m) => m.from));
  const runner = over ? board.findIndex((v, i) => (v === YOU && xy(i)[1] === 0) || (v === AI && xy(i)[1] === N - 1)) : -1;

  return (
    <div className={d.game}>
      {tips && <FirstTimeTips tips={BREACH_TIPS} onClose={() => setTips(false)} />}
      <GameHud round={moves} label="Moves" prompt={<DuelPrompt over={over} result={outcome.result} turn={turn === YOU ? "you" : "ai"} text={!over && turn === YOU ? (sel === null ? "Pick a pawn" : "Pick a square") : undefined} />} score={over ? outcome.points : 0} timer={null} />
      <DuelTally you={outcome.you} ai={outcome.ai} turn={over ? "over" : turn === YOU ? "you" : "ai"} youMark={<span className={`${d.mark} ${d.markYou}`} />} aiMark={<span className={`${d.mark} ${d.markAi}`} />} bar={outcome.you / (outcome.you + outcome.ai || 1)} />
      <div className={d.boardWrap}>
        <div className={s.board} data-testid="breach-board" data-turn={over ? "over" : turn === YOU ? "you" : "ai"}>
          {board.map((v, i) => {
            const t = targets.find((m) => m.to === i);
            const [x, y] = xy(i);
            return (
              <button
                key={i}
                type="button"
                className={s.sq}
                data-cell={i}
                data-dark={(x + y) % 2 || undefined}
                data-target={t ? (t.capture ? "capture" : "move") : undefined}
                data-movable={movable.has(i) || undefined}
                data-goal={y === 0 ? "you" : y === N - 1 ? "ai" : undefined}
                data-trail={last && (last.from === i || last.to === i) ? "1" : undefined}
                onClick={() => tap(i)}
                disabled={turn !== YOU || over}
                aria-label={v === YOU ? "Your pawn" : v === AI ? "Computer pawn" : v === ROCK ? "Rock" : t ? "Move here" : "Empty"}
              >
                {v === ROCK && <span className={s.rock} />}
                {t && <span className={s.dot} />}
              </button>
            );
          })}
          {pieces.map((p) => {
            const [x, y] = xy(p.at);
            return (
              <span
                key={p.id}
                className={s.pawn}
                data-side={p.side === YOU ? "you" : "ai"}
                data-sel={sel === p.at || undefined}
                data-runner={runner === p.at || undefined}
                style={{ transform: `translate(${x * 100}%, ${y * 100}%)` }}
              >
                <i />
              </span>
            );
          })}
          {dying.map((p) => {
            const [x, y] = xy(p.at);
            return (
              <span key={`d${p.id}`} className={s.pawn} data-side={p.side === YOU ? "you" : "ai"} data-dying style={{ transform: `translate(${x * 100}%, ${y * 100}%)` }}>
                <i />
              </span>
            );
          })}
        </div>
        <DuelBanner result={over ? outcome.result : null} sub={over ? (outcome.result === "win" ? "You broke through" : "The computer broke through") : undefined} />
      </div>
      <DuelFooter
        over={over}
        onFinish={finish}
        hint="Capture diagonally only. Keep a guard at home."
        summary={outcome.result === "win" ? `600 + ${outcome.points - 600} for pawns kept and taken` : `25 per pawn taken (${12 - outcome.ai}) + 15 per row reached`}
      />
      <div className={d.tipsRow}>
        <TipsLink onOpen={() => setTips(true)} />
      </div>
    </div>
  );
}
