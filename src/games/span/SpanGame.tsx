"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FirstTimeTips, TipsLink, useFirstTime } from "@/games/kit/FirstTimeTips";
import { GameHud } from "@/games/kit/GameHud";
import { DuelBanner, DuelFooter, DuelPrompt, DuelTally, duelStyles as d, useAiTurn, useDuelEndSound } from "@/games/kit/Duel";
import type { GameViewProps } from "@/platform/types";
import { AI, aiMove, type Board, createSetup, distance, GOLD, N, play, scoreGame, type Side, stonesOf, winner, winningPath, YOU } from "./logic";
import { SPAN_TIPS } from "./tips";
import { sfx } from "@/platform/sfx";
import s from "./Span.module.css";

const H = 0.866;
/** Board size in hex widths: a tall parallelogram, so cells stay big on a phone. */
const W_UNITS = 0.75 * (N - 1) + 1;
const H_UNITS = H * (N - 1 + (N - 1) / 2 + 1);
const centre = (i: number) => {
  const r = Math.floor(i / N);
  const c = i % N;
  return [0.5 + 0.75 * c, H / 2 + H * (r + c / 2)] as const;
};

/** The zig-zag outline of one edge of the board, pushed a little outward, for the coloured edge bands. */
function edgePath(edge: "top" | "bottom" | "left" | "right") {
  const pts: [number, number][] = [];
  for (let k = 0; k < N; k++) {
    const i = edge === "top" ? k : edge === "bottom" ? (N - 1) * N + k : edge === "left" ? k * N : k * N + N - 1;
    const [x, y] = centre(i);
    if (edge === "top") pts.push([x - 0.25, y - H / 2], [x + 0.25, y - H / 2], ...(k < N - 1 ? [[x + 0.5, y] as [number, number]] : []));
    if (edge === "bottom") pts.push(...(k > 0 ? [[x - 0.5, y] as [number, number]] : []), [x - 0.25, y + H / 2], [x + 0.25, y + H / 2]);
    if (edge === "left") pts.push([x - 0.25, y - H / 2], [x - 0.5, y], [x - 0.25, y + H / 2]);
    if (edge === "right") pts.push([x + 0.25, y - H / 2], [x + 0.5, y], [x + 0.25, y + H / 2]);
  }
  const [dx, dy] = edge === "top" ? [0, -0.07] : edge === "bottom" ? [0, 0.07] : edge === "left" ? [-0.07, 0] : [0.07, 0];
  return pts.map(([x, y]) => `${(x + dx).toFixed(3)},${(y + dy).toFixed(3)}`).join(" ");
}

export function SpanGame({ seed, onFinish }: GameViewProps) {
  const [tips, setTips] = useFirstTime("span");
  const setup = useMemo(() => createSetup(seed), [seed]);
  const [board, setBoard] = useState<Board>(setup.board);
  const [turn, setTurn] = useState<Side>(YOU);
  const [last, setLast] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const start = useRef(0);
  const finished = useRef(false);

  useEffect(() => {
    start.current = performance.now();
  }, []);

  const won = winner(board);
  const over = won !== null;
  const outcome = over ? scoreGame(board) : null;
  useDuelEndSound(outcome?.result);
  const path = useMemo(() => new Set(won ? (winningPath(board, won) ?? []) : []), [board, won]);
  const youNeed = distance(board, YOU);
  const aiNeed = distance(board, AI);

  const put = useCallback((b: Board, i: number, side: Side) => {
    const nb = play(b, i, side);
    setBoard(nb);
    setLast(i);
    sfx.place();
    if (winner(nb) === null) setTurn(side === YOU ? AI : YOU);
  }, []);

  const tap = (i: number) => {
    if (turn !== YOU || over || board[i] !== 0) return;
    setMoves((m) => m + 1);
    put(board, i, YOU);
  };

  useAiTurn(turn === AI && !over, () => put(board, aiMove(board, setup.aiSeed, "normal"), AI), 600, board);

  const finish = useCallback(() => {
    if (finished.current || !outcome) return;
    finished.current = true;
    onFinish({ score: outcome.points, rounds: [{ quality: outcome.quality, points: outcome.points }], durationMs: Math.round(performance.now() - start.current) });
  }, [outcome, onFinish]);

  const used = stonesOf(board, YOU);

  return (
    <div className={d.game}>
      {tips && <FirstTimeTips tips={SPAN_TIPS} onClose={() => setTips(false)} />}
      <GameHud round={moves} label="Moves" prompt={<DuelPrompt over={over} result={outcome?.result} turn={turn === YOU ? "you" : "ai"} text={over ? (won === YOU ? "Your road is through" : "The computer got across") : youNeed === 1 ? "One more hex links you" : aiNeed === 1 ? "Block it now" : undefined} />} score={outcome?.points ?? 0} timer={null} />
      <DuelTally
        you={youNeed === Infinity ? "–" : youNeed}
        ai={aiNeed === Infinity ? "–" : aiNeed}
        youLabel="You need"
        aiLabel="It needs"
        turn={over ? "over" : turn === YOU ? "you" : "ai"}
        youMark={<span className={`${d.mark} ${d.markYou}`} />}
        aiMark={<span className={`${d.mark} ${d.markAi}`} />}
        bar={Number.isFinite(youNeed) && Number.isFinite(aiNeed) && youNeed + aiNeed ? aiNeed / (youNeed + aiNeed) : won === YOU ? 1 : 0}
      />
      <div className={d.boardWrap}>
        <div className={s.board} data-testid="span" data-turn={over ? "over" : turn === YOU ? "you" : "ai"} style={{ aspectRatio: `${W_UNITS} / ${H_UNITS}` }}>
          <svg className={s.edges} viewBox={`0 0 ${W_UNITS} ${H_UNITS}`} preserveAspectRatio="none" aria-hidden>
            <polyline points={edgePath("left")} className={s.edgeAi} />
            <polyline points={edgePath("right")} className={s.edgeAi} />
            <polyline points={edgePath("top")} className={s.edgeYou} />
            <polyline points={edgePath("bottom")} className={s.edgeYou} />
          </svg>
          {board.map((v, i) => {
            const [x, y] = centre(i);
            const free = v === 0 && turn === YOU && !over;
            return (
              <button
                key={i}
                type="button"
                className={s.hex}
                data-cell={i}
                data-legal={free || undefined}
                data-owner={v === YOU ? "you" : v === AI ? "ai" : v === GOLD ? "gold" : undefined}
                data-path={path.has(i) || undefined}
                data-last={last === i || undefined}
                disabled={!free}
                onClick={() => tap(i)}
                style={{ left: `${((x - 0.5) / W_UNITS) * 100}%`, top: `${((y - H / 2) / H_UNITS) * 100}%`, width: `${100 / W_UNITS}%`, height: `${(H / H_UNITS) * 100}%`, animationDelay: path.has(i) ? `${Math.floor(i / N) * 60}ms` : undefined }}
                aria-label={v === YOU ? "Your hex" : v === AI ? "Computer hex" : v === GOLD ? "Gold hex, counts for both" : `Claim row ${Math.floor(i / N) + 1}, column ${(i % N) + 1}`}
              >
                <span className={s.face} />
              </button>
            );
          })}
        </div>
        <DuelBanner result={outcome?.result} sub={over ? (won === YOU ? `Linked with ${used} stones` : "Left to right, it got through") : undefined} />
      </div>
      <DuelFooter
        over={over}
        onFinish={finish}
        hint="Numbers show the fewest empty hexes each road still needs. Gold counts for both."
        summary={outcome?.result === "win" ? `600 for the win + ${outcome.points - 600} for using ${used} stones` : `40 per hex your road had covered`}
      />
      <div className={d.tipsRow}>
        <TipsLink onOpen={() => setTips(true)} />
      </div>
    </div>
  );
}
