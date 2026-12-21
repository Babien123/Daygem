"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FirstTimeTips, TipsLink, useFirstTime } from "@/games/kit/FirstTimeTips";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { DuelBanner, DuelFooter, DuelPrompt, DuelTally, duelStyles as d, useAiTurn, useDuelEndSound } from "@/games/kit/Duel";
import type { GameViewProps } from "@/platform/types";
import { AI, aiMove, type Board, createSetup, EMPTY, groups, legalMoves, N, play, scoreGame, type Side, YOU } from "./logic";
import { SNARE_TIPS } from "./tips";
import { sfx } from "@/platform/sfx";
import s from "./Snare.module.css";

interface State {
  board: Board;
  turn: Side;
  winner: Side | null;
  last: number | null;
  /** Stones taken by the winning move, still drawn as they fade out. */
  taken: { at: number[]; side: Side } | null;
  /** Why the game ended without a capture (a side had no legal move). */
  stuck: boolean;
}

export function SnareGame({ seed, onFinish }: GameViewProps) {
  const [tips, setTips] = useFirstTime("snare");
  const setup = useMemo(() => createSetup(seed), [seed]);
  const [st, setSt] = useState<State>({ board: setup.board, turn: YOU, winner: null, last: null, taken: null, stuck: false });
  const [moves, setMoves] = useState(0);
  const start = useRef(0);
  const finished = useRef(false);
  const wrap = useRef<HTMLDivElement>(null);
  const [bursts, burst] = useBursts();

  useEffect(() => {
    start.current = performance.now();
  }, []);

  const over = st.winner !== null;
  const outcome = over ? scoreGame(st.winner, { yourMoves: moves, captured: st.winner === YOU ? (st.taken?.at.length ?? 0) : 0 }) : null;
  useDuelEndSound(outcome?.result);

  const gs = useMemo(() => groups(st.board), [st.board]);
  const legal = useMemo(() => (st.turn === YOU && !over ? new Set(legalMoves(st.board, YOU)) : new Set<number>()), [st, over]);
  /** Liberty count of the group each stone belongs to. */
  const libsOf = useMemo(() => {
    const m = new Map<number, number>();
    for (const g of gs) for (const k of g.stones) m.set(k, g.libs.length);
    return m;
  }, [gs]);
  /** Crossings that would capture right now (the last gap of an opponent group in atari). */
  const snareAt = useMemo(() => new Set(gs.filter((g) => g.side === AI && g.libs.length === 1).map((g) => g.libs[0]!)), [gs]);
  const minLibs = (side: Side) => {
    const ls = gs.filter((g) => g.side === side).map((g) => g.libs.length);
    return ls.length ? Math.min(...ls) : 0;
  };

  // A side with no legal move at all on its turn loses (very rare on this board).
  useEffect(() => {
    if (over || legalMoves(st.board, st.turn).length) return;
    setSt((p) => ({ ...p, winner: p.turn === YOU ? AI : YOU, stuck: true }));
  }, [st.board, st.turn, over]);

  const apply = useCallback((from: State, at: number, side: Side): State | null => {
    const r = play(from.board, at, side);
    if (!r) return null;
    sfx.place();
    if (r.captured.length) {
      window.setTimeout(() => sfx.thud(), 160);
      return { board: r.board, turn: side, winner: side, last: at, taken: { at: r.captured, side: side === YOU ? AI : YOU }, stuck: false };
    }
    return { ...from, board: r.board, turn: side === YOU ? AI : YOU, last: at };
  }, []);

  const tap = (i: number, el: HTMLElement) => {
    if (!legal.has(i)) return;
    const next = apply(st, i, YOU);
    if (!next) return;
    setMoves((m) => m + 1);
    setSt(next);
    if (next.winner === YOU && wrap.current) {
      const a = wrap.current.getBoundingClientRect();
      const b = el.getBoundingClientRect();
      burst({ x: ((b.left - a.left + b.width / 2) / a.width) * 100, y: ((b.top - a.top + b.height / 2) / a.height) * 100, tone: "great", label: "Snared!", sparks: 14 });
    }
  };

  useAiTurn(st.turn === AI && !over, () => {
    const m = aiMove(st.board, setup.aiSeed, "normal");
    if (m < 0) return setSt((p) => ({ ...p, winner: YOU, stuck: true }));
    const next = apply(st, m, AI);
    if (next) setSt(next);
  }, 650, st.board);

  const finish = useCallback(() => {
    if (finished.current || !outcome) return;
    finished.current = true;
    onFinish({ score: outcome.points, rounds: [{ quality: outcome.quality, points: outcome.points }], durationMs: Math.round(performance.now() - start.current) });
  }, [outcome, onFinish]);

  const youMin = minLibs(YOU);
  const aiMin = minLibs(AI);
  const promptText = over
    ? st.stuck
      ? st.winner === YOU ? "The computer has no move" : "You have no move"
      : st.winner === YOU ? "Snared! You win" : "Your stones were taken"
    : snareAt.size ? "Snare it: fill the last gap" : youMin === 1 ? "Danger: one gap left" : undefined;

  return (
    <div className={d.game}>
      {tips && <FirstTimeTips tips={SNARE_TIPS} onClose={() => setTips(false)} />}
      <GameHud round={moves} label="Moves" prompt={<DuelPrompt over={over} result={outcome?.result} turn={st.turn === YOU ? "you" : "ai"} text={promptText} />} score={outcome?.points ?? 0} timer={null} />
      <DuelTally
        you={youMin}
        ai={aiMin}
        youLabel="Your air"
        aiLabel="Its air"
        turn={over ? "over" : st.turn === YOU ? "you" : "ai"}
        youMark={<span className={`${d.mark} ${d.markYou}`} />}
        aiMark={<span className={`${d.mark} ${d.markAi}`} />}
        bar={youMin + aiMin ? youMin / (youMin + aiMin) : 0.5}
      />
      <div className={d.boardWrap} ref={wrap}>
        <div className={s.board} data-testid="snare" data-turn={over ? "over" : st.turn === YOU ? "you" : "ai"} style={{ "--n": N } as React.CSSProperties}>
          {st.board.map((v, i) => {
            const r = Math.floor(i / N);
            const c = i % N;
            const ok = legal.has(i);
            const takenNow = st.taken?.at.includes(i);
            const side = v === YOU ? "you" : v === AI ? "ai" : takenNow ? (st.taken!.side === YOU ? "you" : "ai") : null;
            const libs = libsOf.get(i);
            return (
              <button
                key={i}
                type="button"
                className={s.pt}
                data-cell={i}
                data-legal={ok || undefined}
                data-snare={(ok && snareAt.has(i)) || undefined}
                data-edge={`${r === 0 ? "t" : ""}${r === N - 1 ? "b" : ""}${c === 0 ? "l" : ""}${c === N - 1 ? "r" : ""}`}
                disabled={!ok}
                onClick={(e) => tap(i, e.currentTarget)}
                aria-label={v === YOU ? "Your stone" : v === AI ? "Computer stone" : ok ? `Place at row ${r + 1}, column ${c + 1}${snareAt.has(i) ? ", captures" : ""}` : "Empty"}
              >
                {side && (
                  <span
                    className={s.stone}
                    data-side={side}
                    data-last={st.last === i || undefined}
                    data-danger={v !== EMPTY && !over ? (libs === 1 ? "1" : libs === 2 ? "2" : undefined) : undefined}
                    data-taken={takenNow || undefined}
                  />
                )}
                {ok && <span className={s.ghost} />}
              </button>
            );
          })}
        </div>
        <Bursts bursts={bursts} />
        <DuelBanner result={outcome?.result} sub={over ? (st.winner === YOU ? `Captured in ${moves} moves` : st.stuck ? "No legal crossing left" : "The computer closed the last gap") : undefined} />
      </div>
      <DuelFooter
        over={over}
        onFinish={finish}
        hint="Air = free crossings around your weakest group. Keep yours above one."
        summary={outcome?.result === "win" ? `600 for the win + ${outcome.points - 600} for a quick snare` : `12 per move you survived (${moves})`}
      />
      <div className={d.tipsRow}>
        <TipsLink onOpen={() => setTips(true)} />
      </div>
    </div>
  );
}
