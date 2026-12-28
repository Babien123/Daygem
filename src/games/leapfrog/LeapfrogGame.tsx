"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FirstTimeTips, TipsLink, useFirstTime } from "@/games/kit/FirstTimeTips";
import { GameHud } from "@/games/kit/GameHud";
import { DuelBanner, DuelFooter, DuelPrompt, DuelTally, duelStyles as d, useAiTurn, useDuelEndSound } from "@/games/kit/Duel";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { White } from "@/games/kit/White";
import type { GameViewProps } from "@/platform/types";
import { AI, aiMove, apply, type Board, count, createSetup, EMPTY, type Move, movesFor, N, scoreGame, type Side, YOU } from "./logic";
import { LEAPFROG_TIPS } from "./tips";
import { sfx } from "@/platform/sfx";
import s from "./Leapfrog.module.css";

/** One hop over one stone; a move that takes three stones is three of them. */
const HOP_MS = 330;

interface State {
  board: Board;
  /** A stable id per stone (or -1), so a stone glides when it hops. */
  ids: number[];
  turn: Side;
  last: Move | null;
  /** Stones taken by the last move, drawn while they fade. */
  gone: { id: number; at: number; side: Side }[];
}

export function LeapfrogGame({ seed, onFinish }: GameViewProps) {
  const [tips, setTips] = useFirstTime("leapfrog");
  const setup = useMemo(() => createSetup(seed), [seed]);
  const [st, setSt] = useState<State>(() => ({ board: setup.board, ids: setup.board.map((v, i) => (v === EMPTY ? -1 : i)), turn: YOU, last: null, gone: [] }));
  const [sel, setSel] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [captured, setCaptured] = useState(0);
  const [bursts, burst] = useBursts();
  const start = useRef(0);
  const finished = useRef(false);

  useEffect(() => {
    start.current = performance.now();
  }, []);

  const yourMoves = useMemo(() => movesFor(st.board, YOU), [st.board]);
  const aiMoves = useMemo(() => movesFor(st.board, AI), [st.board]);
  const stuck = (st.turn === YOU ? yourMoves : aiMoves).length === 0;
  const over = stuck;
  const winner: Side | null = over ? (st.turn === YOU ? AI : YOU) : null;
  const outcome = winner ? scoreGame(winner, st.board, captured) : null;
  useDuelEndSound(outcome?.result);

  const live = st.turn === YOU && !over ? yourMoves : [];
  const movable = useMemo(() => new Set(live.map((m) => m.from)), [live]);
  const landings = useMemo(() => new Map(sel === null ? [] : live.filter((m) => m.from === sel).map((m) => [m.to, m] as const)), [live, sel]);

  const go = useCallback((from: State, m: Move) => {
    const ids = from.ids.slice();
    const gone = m.taken.map((t) => ({ id: ids[t]!, at: t, side: from.board[t] as Side }));
    ids[m.to] = ids[m.from]!;
    ids[m.from] = -1;
    for (const t of m.taken) ids[t] = -1;
    setSt({ board: apply(from.board, m), ids, turn: from.turn === YOU ? AI : YOU, last: m, gone });
    sfx.whoosh();
    // Each stone pops as the jumper comes over it.
    m.taken.forEach((t, k) =>
      window.setTimeout(() => {
        sfx.pop();
        burst({ x: ((t % N) + 0.5) * (100 / N), y: (Math.floor(t / N) + 0.5) * (100 / N), tone: from.turn === YOU ? "great" : "bad", sparks: 10, spread: 52, label: k > 0 && from.turn === YOU ? `×${k + 1}` : undefined });
      }, HOP_MS * (k + 0.5)),
    );
  }, [burst]);

  const tap = (i: number) => {
    if (st.turn !== YOU || over) return;
    const m = landings.get(i);
    if (m) {
      setSel(null);
      setMoves((n) => n + 1);
      setCaptured((n) => n + m.taken.length);
      go(st, m);
      return;
    }
    if (movable.has(i)) {
      setSel(sel === i ? null : i);
      sfx.tap();
    } else setSel(null);
  };

  useAiTurn(st.turn === AI && !over, () => {
    const m = aiMove(st.board, setup.aiSeed, "normal");
    if (m) go(st, m);
  }, 500 + HOP_MS * (st.last?.taken.length ?? 1), st.board);

  const finish = useCallback(() => {
    if (finished.current || !outcome) return;
    finished.current = true;
    onFinish({ score: outcome.points, rounds: [{ quality: outcome.quality, points: outcome.points }], durationMs: Math.round(performance.now() - start.current) });
  }, [outcome, onFinish]);

  const pieces: { id: number; at: number; side: Side; dying?: boolean }[] = [];
  st.ids.forEach((id, at) => id >= 0 && pieces.push({ id, at, side: st.board[at] as Side }));
  for (const g of st.gone) pieces.push({ ...g, dying: true });
  pieces.sort((a, b) => a.id - b.id);
  const yourJumps = yourMoves.length;
  const aiJumps = aiMoves.length;

  return (
    <div className={d.game}>
      {tips && <FirstTimeTips tips={LEAPFROG_TIPS} onClose={() => setTips(false)} />}
      <GameHud
        round={moves}
        label="Moves"
        prompt={<DuelPrompt over={over} result={outcome?.result} turn={st.turn === YOU ? "you" : "ai"} text={over ? (winner === YOU ? "The computer is stuck" : "You have no jump left") : sel !== null ? "Tap a gold ring" : "Pick a stone to hop"} />}
        score={outcome?.points ?? 0}
      />
      <DuelTally
        you={yourJumps}
        ai={aiJumps}
        youLabel="Your jumps"
        aiLabel="Its jumps"
        turn={over ? "over" : st.turn === YOU ? "you" : "ai"}
        youMark={<i className={s.mark} data-side="you" />}
        aiMark={<i className={s.mark} data-side="ai" />}
        bar={yourJumps + aiJumps ? yourJumps / (yourJumps + aiJumps) : winner === YOU ? 1 : 0}
      />
      <div className={d.boardWrap}>
        <div className={s.board} data-testid="leapfrog" data-turn={over ? "over" : st.turn === YOU ? "you" : "ai"} data-selected={sel ?? undefined}>
          <div className={s.field}>
            {st.board.map((v, i) => {
              const land = landings.has(i);
              const can = movable.has(i);
              return (
                <button
                  key={i}
                  type="button"
                  className={s.sq}
                  data-cell={i}
                  data-movable={can || undefined}
                  data-selected={sel === i || undefined}
                  data-landing={land || undefined}
                  data-trail={(st.last && (st.last.from === i || st.last.taken.includes(i))) || undefined}
                  disabled={!can && !land}
                  onClick={() => tap(i)}
                  aria-label={land ? `Hop here, takes ${landings.get(i)!.taken.length}` : v === YOU ? (can ? "Your stone, can hop" : "Your stone") : v === AI ? "Computer stone" : "Empty"}
                >
                  {land && <span className={s.ring}>{landings.get(i)!.taken.length > 1 ? `×${landings.get(i)!.taken.length}` : ""}</span>}
                </button>
              );
            })}
            <div className={s.layer} aria-hidden>
              {pieces.map((p) => {
                const hops = st.last?.to === p.at && !p.dying ? st.last.taken.length : 0;
                return (
                  <span
                    key={p.id}
                    className={s.stone}
                    data-side={p.side === YOU ? "you" : "ai"}
                    data-dying={p.dying || undefined}
                    data-hop={hops ? "" : undefined}
                    data-selected={(!p.dying && sel === p.at) || undefined}
                    data-glad={(over && p.side === winner) || undefined}
                    style={{ transform: `translate(${(p.at % N) * 100}%, ${Math.floor(p.at / N) * 100}%)`, "--hops": hops || 1, "--k": p.dying ? st.last!.taken.indexOf(p.at) : p.id % 7 } as React.CSSProperties}
                  >
                    <i>
                      <White className={s.glint} />
                    </i>
                  </span>
                );
              })}
            </div>
            <Bursts bursts={bursts} />
          </div>
        </div>
        <DuelBanner result={outcome?.result} sub={over ? (winner === YOU ? `You kept ${count(st.board, YOU)} stones` : "No jump on your turn") : undefined} />
      </div>
      <DuelFooter
        over={over}
        onFinish={finish}
        hint="Every move must take a stone. No jump on your turn and you lose."
        summary={outcome?.result === "win" ? `600 for the win + 15 per stone you kept + 10 per open jump` : `30 per stone you took (${captured})`}
      />
      <div className={d.tipsRow}>
        <TipsLink onOpen={() => setTips(true)} />
      </div>
    </div>
  );
}
