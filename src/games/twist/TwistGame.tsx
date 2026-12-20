"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FirstTimeTips, TipsLink, useFirstTime } from "@/games/kit/FirstTimeTips";
import { GameHud } from "@/games/kit/GameHud";
import { DuelBanner, DuelFooter, DuelPrompt, DuelTally, duelStyles as d, useAiTurn, useDuelEndSound } from "@/games/kit/Duel";
import type { GameViewProps } from "@/platform/types";
import { AI, aiMove, type Board, createSetup, EMPTY, N, result, rotate, scoreGame, type Side, STONE, type Twist, YOU } from "./logic";
import { TWIST_TIPS } from "./tips";
import { sfx } from "@/platform/sfx";
import s from "./Twist.module.css";

const SPIN_MS = 460;
const quadCells = (q: number) => {
  const ox = q % 2 ? 3 : 0;
  const oy = q >= 2 ? 3 : 0;
  return Array.from({ length: 9 }, (_, k) => (oy + Math.floor(k / 3)) * N + ox + (k % 3));
};

export function TwistGame({ seed, onFinish }: GameViewProps) {
  const [tips, setTips] = useFirstTime("twist");
  const setup = useMemo(() => createSetup(seed), [seed]);
  const [board, setBoard] = useState<Board>(setup.board);
  const [turn, setTurn] = useState<Side>(YOU);
  /** Your marble is down and waiting for a twist. */
  const [placed, setPlaced] = useState<number | null>(null);
  const [spin, setSpin] = useState<Twist | null>(null);
  const [lastAt, setLastAt] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  /** The computer's marble is down and its twist is coming. */
  const [aiPending, setAiPending] = useState(false);
  const start = useRef(0);
  const finished = useRef(false);
  const timer = useRef(0);

  useEffect(() => {
    start.current = performance.now();
    return () => window.clearTimeout(timer.current);
  }, []);

  const res = result(board);
  // Lines only count after the twist.
  const over = res.over && !spin && placed === null && !aiPending;
  const outcome = scoreGame(board);
  useDuelEndSound(over ? outcome.result : null);

  /** Show the marble, spin the corner, then commit. */
  const doTwist = useCallback((b: Board, t: Twist, by: Side, at: number) => {
    setSpin(t);
    sfx.whoosh();
    timer.current = window.setTimeout(() => {
      const r = rotate(b, t);
      setBoard(r);
      setSpin(null);
      setPlaced(null);
      setAiPending(false);
      // Follow the marble as it turns with its corner.
      setLastAt(rotate(b.map((v, i) => (i === at ? 9 : 0)) as unknown as Board, t).findIndex((v) => (v as number) === 9));
      sfx.place();
      setTurn(by === YOU ? AI : YOU);
    }, SPIN_MS);
  }, []);

  const tapHole = (i: number) => {
    if (turn !== YOU || over || spin) return;
    if (placed === i) {
      // Pick it back up.
      const b = board.slice();
      b[i] = EMPTY;
      setBoard(b);
      setPlaced(null);
      sfx.back();
      return;
    }
    if (placed !== null || board[i] !== EMPTY) return;
    const b = board.slice();
    b[i] = YOU;
    setBoard(b);
    setPlaced(i);
    setLastAt(i);
    sfx.place();
  };

  const twist = (t: Twist) => {
    if (turn !== YOU || placed === null || spin) return;
    setMoves((m) => m + 1);
    doTwist(board, t, YOU, placed);
  };

  // A board can be won by the marble alone (before the twist): then the twist still happens, as in the rules.
  useAiTurn(
    turn === AI && !over && !spin && !aiPending,
    () => {
      const m = aiMove(board, setup.seed);
      const b = board.slice();
      b[m.at] = AI;
      setAiPending(true);
      setBoard(b);
      setLastAt(m.at);
      sfx.place();
      timer.current = window.setTimeout(() => doTwist(b, m.twist, AI, m.at), 520);
    },
    600,
    board,
  );

  const finish = useCallback(() => {
    if (finished.current || !over) return;
    finished.current = true;
    onFinish({ score: outcome.points, rounds: [{ quality: outcome.quality, points: outcome.points }], durationMs: Math.round(performance.now() - start.current) });
  }, [over, outcome.points, outcome.quality, onFinish]);

  const canTwist = turn === YOU && placed !== null && !spin && !over;
  const empty = board.filter((v) => v === EMPTY).length;
  const prompt = over ? undefined : turn === AI ? undefined : placed === null ? "Place a marble" : "Now turn a corner";

  return (
    <div className={d.game}>
      {tips && <FirstTimeTips tips={TWIST_TIPS} onClose={() => setTips(false)} />}
      <GameHud round={moves} label="Moves" prompt={<DuelPrompt over={over} result={outcome.result} turn={turn === YOU ? "you" : "ai"} text={prompt} />} score={over ? outcome.points : 0} timer={null} />
      <DuelTally you={board.filter((v) => v === YOU).length} ai={board.filter((v) => v === AI).length} youLabel="You" aiLabel="Computer" turn={over ? "over" : turn === YOU ? "you" : "ai"} youMark={<span className={`${d.mark} ${d.markYou}`} />} aiMark={<span className={`${d.mark} ${d.markAi}`} />} bar={false} />
      <div className={`${d.boardWrap} ${s.wrap}`}>
        <div className={s.board} data-testid="twist-board" data-turn={over ? "over" : spin || aiPending ? "busy" : turn === YOU ? (placed === null ? "place" : "twist") : "ai"}>
          {[0, 1, 2, 3].map((q) => (
            <div key={q} className={s.quad} data-q={q} data-spin={spin?.q === q ? (spin.dir === 1 ? "cw" : "ccw") : undefined} data-armed={canTwist || undefined}>
              {quadCells(q).map((i) => {
                const v = board[i];
                return (
                  <button
                    key={i}
                    type="button"
                    className={s.hole}
                    data-cell={i}
                    data-open={(turn === YOU && !over && !spin && ((placed === null && v === EMPTY) || placed === i)) || undefined}
                    data-win={over && res.line.includes(i) ? (v === YOU ? "you" : "ai") : undefined}
                    onClick={() => tapHole(i)}
                    disabled={turn !== YOU || over || !!spin || !(v === EMPTY || placed === i)}
                    aria-label={v === YOU ? (placed === i ? "Your new marble (tap to take back)" : "Your marble") : v === AI ? "Computer marble" : v === STONE ? "Stone" : "Empty hole"}
                  >
                    {(v === YOU || v === AI) && <span className={s.marble} data-side={v === YOU ? "you" : "ai"} data-new={lastAt === i || undefined} />}
                    {v === STONE && <span className={s.stone} />}
                  </button>
                );
              })}
              {canTwist && (
                <>
                  <button type="button" className={s.arrow} data-dir="ccw" data-testid={`twist-${q}-ccw`} onClick={() => twist({ q, dir: -1 })} aria-label={`Turn corner ${q + 1} anticlockwise`}>
                    <svg viewBox="0 0 24 24"><path d="M5 13a7 7 0 1 0 2-5" /><path d="M7 3v5h5" /></svg>
                  </button>
                  <button type="button" className={s.arrow} data-dir="cw" data-testid={`twist-${q}-cw`} onClick={() => twist({ q, dir: 1 })} aria-label={`Turn corner ${q + 1} clockwise`}>
                    <svg viewBox="0 0 24 24"><path d="M19 13a7 7 0 1 1-2-5" /><path d="M17 3v5h-5" /></svg>
                  </button>
                </>
              )}
            </div>
          ))}
        </div>
        <DuelBanner result={over ? outcome.result : null} sub={over ? (res.winner === YOU ? `Five in a row, ${empty} holes to spare` : res.winner === AI ? "The computer made five" : "No five for anyone") : undefined} />
      </div>
      <DuelFooter
        over={over}
        onFinish={finish}
        hint={placed !== null ? "Tap your new marble to take it back." : "Look for a twist that slides two of your lines together."}
        summary={outcome.result === "win" ? `660 + 14 × ${empty} empty holes` : outcome.result === "draw" ? "400 for a draw" : "10 per marble + 30 per marble in your best open line"}
      />
      <div className={d.tipsRow}>
        <TipsLink onOpen={() => setTips(true)} />
      </div>
    </div>
  );
}
