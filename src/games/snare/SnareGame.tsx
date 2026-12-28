"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DuelBanner, DuelFooter, DuelPrompt, DuelTally, duelStyles as d, useAiTurn, useDuelEndSound } from "@/games/kit/Duel";
import { FirstTimeTips, TipsLink, useFirstTime } from "@/games/kit/FirstTimeTips";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { type Chain, Chains, Stone, U, Wood } from "./Goban";
import { AI, aiMove, type Board, createSetup, groups, legalMoves, N, play, scoreGame, type Side, YOU } from "./logic";
import { SNARE_TIPS } from "./tips";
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
  const [bursts, burst] = useBursts();

  useEffect(() => {
    start.current = performance.now();
  }, []);

  const over = st.winner !== null;
  const outcome = over ? scoreGame(st.winner, { yourMoves: moves, captured: st.winner === YOU ? (st.taken?.at.length ?? 0) : 0 }) : null;
  useDuelEndSound(outcome?.result);

  const gs = useMemo(() => groups(st.board), [st.board]);
  const legal = useMemo(() => (st.turn === YOU && !over ? new Set(legalMoves(st.board, YOU)) : new Set<number>()), [st, over]);
  const chains = useMemo<Chain[]>(() => gs.map((g) => ({ side: g.side === YOU ? "you" : "ai", stones: g.stones, air: over ? 9 : g.libs.length })), [gs, over]);
  /** Crossings that would capture right now (the last gap of an opponent group in atari). */
  const snareAt = useMemo(() => new Set(gs.filter((g) => g.side === AI && g.libs.length === 1).map((g) => g.libs[0]!)), [gs]);
  /** The last gap of your own groups: fill it to run. */
  const gapAt = useMemo(() => new Set(gs.filter((g) => g.side === YOU && g.libs.length === 1).map((g) => g.libs[0]!)), [gs]);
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

  const tap = (i: number) => {
    if (!legal.has(i)) return;
    const next = apply(st, i, YOU);
    if (!next) return;
    setMoves((m) => m + 1);
    setSt(next);
    const at = { x: 3 + (((i % N) + 0.5) / N) * 94, y: 3 + ((Math.floor(i / N) + 0.5) / N) * 94 };
    // Kept off the edges, or the word is cut by the side of the phone.
    if (next.winner === YOU) burst({ x: Math.min(82, Math.max(18, at.x)), y: Math.max(14, at.y), tone: "good", label: "Snared!", sparks: 18, spread: 90 });
    else burst({ ...at, tone: "accent", sparks: 6, spread: 38 });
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
    <div className={`${d.game} ${s.game}`}>
      {tips && <FirstTimeTips tips={SNARE_TIPS} onClose={() => setTips(false)} />}
      <GameHud round={moves} label="Moves" prompt={<DuelPrompt over={over} result={outcome?.result} turn={st.turn === YOU ? "you" : "ai"} text={promptText} />} score={outcome?.points ?? 0} />
      <DuelTally
        you={youMin}
        ai={aiMin}
        youLabel="Your air"
        aiLabel="Its air"
        turn={over ? "over" : st.turn === YOU ? "you" : "ai"}
        youMark={<span className={s.mark}><Stone side="you" /></span>}
        aiMark={<span className={s.mark}><Stone side="ai" /></span>}
        bar={youMin + aiMin ? youMin / (youMin + aiMin) : 0.5}
      />
      <div className={d.boardWrap}>
        <div className={s.board} data-testid="snare" data-turn={over ? "over" : st.turn === YOU ? "you" : "ai"}>
          <div className={s.field}>
            <svg viewBox={`0 0 ${N * U} ${N * U}`} className={s.plank} aria-hidden>
              <Wood n={N} />
            </svg>
            <svg viewBox={`0 0 ${N * U} ${N * U}`} className={s.under} aria-hidden>
              <Chains chains={chains} n={N} />
            </svg>
            {st.board.map((v, i) => {
              const ok = legal.has(i);
              const takenAt = st.taken?.at.indexOf(i) ?? -1;
              const side = v === YOU ? "you" : v === AI ? "ai" : takenAt >= 0 ? (st.taken!.side === YOU ? "you" : "ai") : null;
              const snare = ok && snareAt.has(i);
              return (
                <button
                  key={i}
                  type="button"
                  className={s.pt}
                  data-cell={i}
                  data-legal={ok || undefined}
                  data-snare={snare || undefined}
                  disabled={!ok}
                  onClick={() => tap(i)}
                  aria-label={v === YOU ? "Your stone" : v === AI ? "Computer stone" : ok ? `Place at row ${Math.floor(i / N) + 1}, column ${(i % N) + 1}${snare ? ", captures" : ""}` : "Empty"}
                >
                  {side && (
                    <span className={s.stone} data-side={side} data-last={st.last === i || undefined} data-taken={takenAt >= 0 || undefined} style={takenAt >= 0 ? ({ "--k": takenAt } as CSSProperties) : undefined}>
                      <Stone side={side} />
                    </span>
                  )}
                  {(snare || gapAt.has(i)) && <span className={s.gap} />}
                  {ok && (
                    <span className={s.ghost}>
                      <Stone side="you" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <Bursts bursts={bursts} />
        </div>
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
