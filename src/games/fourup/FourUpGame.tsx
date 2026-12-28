"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FirstTimeTips, TipsLink, useFirstTime } from "@/games/kit/FirstTimeTips";
import { GameHud } from "@/games/kit/GameHud";
import { DuelBanner, DuelFooter, DuelPrompt, DuelTally, duelStyles as d, useAiTurn, useDuelEndSound } from "@/games/kit/Duel";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps } from "@/platform/types";
import { AI, aiMove, type Board, COLS, createSetup, drop, dropRow, isOver, legalCols, ROWS, scoreGame, STONE, type Side, YOU } from "./logic";
import { FOURUP_TIPS } from "./tips";
import { sfx } from "@/platform/sfx";
import s from "./FourUp.module.css";

export function FourUpGame({ seed, onFinish }: GameViewProps) {
  const [tips, setTips] = useFirstTime("fourup");
  const setup = useMemo(() => createSetup(seed), [seed]);
  const [board, setBoard] = useState<Board>(setup.board);
  const [turn, setTurn] = useState<Side>(YOU);
  const [last, setLast] = useState<{ at: number; by: Side } | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const start = useRef(0);
  const finished = useRef(false);

  useEffect(() => {
    start.current = performance.now();
  }, []);

  const over = isOver(board);
  const outcome = scoreGame(board);
  useDuelEndSound(over ? outcome.result : null);
  const cols = useMemo(() => (turn === YOU && !over ? legalCols(board) : []), [board, turn, over]);

  const play = useCallback(
    (col: number, by: Side) => {
      const r = drop(board, col, by);
      setBoard(r.board);
      setLast({ at: r.at, by });
      const rowFromTop = ROWS - 1 - Math.floor(r.at / COLS);
      // The thunk lands after the fall.
      window.setTimeout(() => sfx.place(), 120 + rowFromTop * 45);
      if (by === YOU) setMoves((m) => m + 1);
      setTurn(by === YOU ? AI : YOU);
    },
    [board],
  );

  const pick = (col: number) => {
    if (turn !== YOU || over || !cols.includes(col)) return;
    setHover(null);
    play(col, YOU);
  };

  useAiTurn(turn === AI && !over, () => play(aiMove(board, setup.seed), AI), 620);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (n >= 1 && n <= COLS) pick(n - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const finish = useCallback(() => {
    if (finished.current || !over) return;
    finished.current = true;
    onFinish({ score: outcome.points, rounds: [{ quality: outcome.quality, points: outcome.points }], durationMs: Math.round(performance.now() - start.current) });
  }, [over, outcome.points, outcome.quality, onFinish]);

  const ghostRow = hover !== null && turn === YOU && !over ? dropRow(board, hover) : -1;
  const empty = board.filter((v) => v === 0).length;
  const youN = board.filter((v) => v === YOU).length;
  const aiN = board.filter((v) => v === AI).length;
  const win = outcome.cells;

  return (
    <div className={d.game}>
      {tips && <FirstTimeTips tips={FOURUP_TIPS} onClose={() => setTips(false)} />}
      <GameHud round={moves} label="Moves" prompt={<DuelPrompt over={over} result={outcome.result} turn={turn === YOU ? "you" : "ai"} />} score={over ? outcome.points : 0} />
      <DuelTally you={youN} ai={aiN} turn={over ? "over" : turn === YOU ? "you" : "ai"} youMark={<span className={`${d.mark} ${d.markYou}`} />} aiMark={<span className={`${d.mark} ${d.markAi}`} />} bar={false} />

      <div className={d.boardWrap}>
        <div className={s.frame} data-testid="fourup-board" data-turn={over ? "over" : turn === YOU ? "you" : "ai"} onPointerLeave={() => setHover(null)}>
          <div className={s.heads} aria-hidden>
            {Array.from({ length: COLS }, (_, c) => (
              <span key={c} className={s.head}>
                {hover === c && ghostRow >= 0 && <span className={s.disc} data-side="you" />}
              </span>
            ))}
          </div>
          <div className={s.grid}>
            {Array.from({ length: COLS }, (_, c) => (
              <button
                key={c}
                type="button"
                className={s.col}
                data-col={c}
                data-legal={cols.includes(c) || undefined}
                disabled={!cols.includes(c)}
                onPointerEnter={() => cols.includes(c) && setHover(c)}
                onFocus={() => cols.includes(c) && setHover(c)}
                onClick={() => pick(c)}
                aria-label={`Column ${c + 1}${cols.includes(c) ? "" : ", full"}`}
              >
                {Array.from({ length: ROWS }, (_, n) => {
                  const r = ROWS - 1 - n;
                  const i = r * COLS + c;
                  const v = board[i];
                  return (
                    <span key={r} className={s.slot} data-cell={i} data-owner={v === YOU ? "you" : v === AI ? "ai" : v === STONE ? "stone" : undefined} data-win={win.includes(i) || undefined}>
                      {(v === YOU || v === AI) && (
                        <span className={s.disc} data-side={v === YOU ? "you" : "ai"} data-anim={last?.at === i ? "drop" : undefined} style={last?.at === i ? ({ "--fall": n + 1 } as React.CSSProperties) : undefined} />
                      )}
                      {v === STONE && <span className={s.stone} />}
                      {ghostRow === r && hover === c && <span className={s.ghost} />}
                    </span>
                  );
                })}
              </button>
            ))}
            <span className={s.plate} aria-hidden />
            {win.map((i) => (
              <span key={`w${i}`} className={s.win} data-side={board[i] === YOU ? "you" : "ai"} style={{ gridColumn: (i % COLS) + 1, gridRow: ROWS - Math.floor(i / COLS) }} aria-hidden />
            ))}
          </div>
        </div>
        <DuelBanner result={over ? outcome.result : null} sub={over ? (outcome.result === "win" ? `Four in a row with ${empty} spaces to spare` : outcome.result === "draw" ? "The frame is full" : "The computer lined up four") : undefined} />
      </div>

      <DuelFooter
        over={over}
        onFinish={finish}
        hint={<>Tap a column<span className={k.keys}> (or keys 1–7)</span>. Watch the diagonals.</>}
        summary={outcome.result === "win" ? `600 for the win + ${outcome.points - 600} for ${empty} empty spaces` : outcome.result === "draw" ? "400 for a draw" : `12 per disc you dropped (${youN})`}
      />
      <div className={d.tipsRow}>
        <TipsLink onOpen={() => setTips(true)} />
      </div>
    </div>
  );
}
