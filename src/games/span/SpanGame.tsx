"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DuelBanner, DuelFooter, DuelPrompt, DuelTally, duelStyles as d, useAiTurn, useDuelEndSound } from "@/games/kit/Duel";
import { FirstTimeTips, TipsLink, useFirstTime } from "@/games/kit/FirstTimeTips";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { Base, Finish, HEX, HitArea, type Rail, Road, spot, TileShape } from "./Hexes";
import { AI, aiMove, type Board, createSetup, distance, GOLD, N, NEIGHBOURS, play, rc, scoreGame, type Side, stonesOf, winner, winningPath, YOU } from "./logic";
import { SPAN_TIPS } from "./tips";
import s from "./Span.module.css";

/** The board in the units of Hexes.tsx, with room round it for the rails and the thick lower edge. */
const PAD = 36;
const WIDTH = 75 * (N - 1) + 100 + 2 * PAD;
const HEIGHT = HEX * (N - 1 + (N - 1) / 2 + 1) + 2 * PAD + 14;
const VIEW = `${-PAD} ${-PAD} ${WIDTH} ${HEIGHT}`;
/** Claimed tiles stand this much higher than their place. */
const RAISED = 9;

const SPOTS = Array.from({ length: N * N }, (_, i) => spot(...rc(i)));

/** One edge of the board, a zigzag just outside its tiles. */
function rail(edge: "top" | "bottom" | "left" | "right"): Rail {
  const out: [number, number][] = [];
  for (let k = 0; k < N; k++) {
    const [x, y] = edge === "top" ? spot(0, k) : edge === "bottom" ? spot(N - 1, k) : edge === "left" ? spot(k, 0) : spot(k, N - 1);
    const h = HEX / 2;
    if (edge === "top") out.push([x - 21, y - h - 14], [x + 32, y - h - 14], ...(k < N - 1 ? [[x + 58, y - 12] as [number, number]] : []));
    // Lower than the others: the tiles' thick sides hang down in front of it.
    if (edge === "bottom") out.push(...(k > 0 ? [[x - 58, y + 28] as [number, number]] : []), [x - 32, y + h + 28], [x + 21, y + h + 28]);
    if (edge === "left") out.push([x - 33, y - h + (k ? 0 : 6)], [x - 64, y], [x - 33, y + h - (k < N - 1 ? 0 : 6)]);
    if (edge === "right") out.push([x + 33, y - h + (k ? 0 : 6)], [x + 64, y], [x + 33, y + h - (k < N - 1 ? 0 : 6)]);
  }
  return { side: edge === "top" || edge === "bottom" ? "you" : "ai", points: out };
}
const RAILS = [rail("left"), rail("right"), rail("top"), rail("bottom")];

const up = ([x, y]: readonly [number, number]) => [x, y - RAISED] as const;
/** Where a tile on an edge meets the rail there, if the edge is one its owner must reach. */
function ashore(i: number, side: Side): Array<readonly [number, number]> {
  const [r, c] = rc(i);
  const [x, y] = SPOTS[i]!;
  if (side === YOU) return [...(r === 0 ? [[x, y - 56] as const] : []), ...(r === N - 1 ? [[x, y + 70] as const] : [])];
  return [...(c === 0 ? [[x - 62, y] as const] : []), ...(c === N - 1 ? [[x + 62, y] as const] : [])];
}

/** Your road so far: lines between your neighbouring tiles (gold ones too) and out to your rails, without the loops that would make it a net. */
function road(board: Board) {
  const group = Array.from({ length: N * N + 2 }, (_, i) => i);
  const root = (i: number): number => (group[i] === i ? i : root(group[i]!));
  const [TOP, BOTTOM] = [N * N, N * N + 1];
  const lines: Array<readonly [readonly [number, number], readonly [number, number]]> = [];
  const join = (i: number, j: number, to: readonly [number, number]) => {
    if (root(i) === root(j)) return;
    group[root(i)] = root(j);
    lines.push([up(SPOTS[i]!), to]);
  };
  board.forEach((v, i) => {
    if (v !== YOU && v !== GOLD) return;
    for (const j of NEIGHBOURS[i]!) if (j > i && (v === YOU ? board[j] === YOU || board[j] === GOLD : board[j] === YOU)) join(i, j, up(SPOTS[j]!));
    if (v === YOU) for (const p of ashore(i, YOU)) join(i, p[1] < SPOTS[i]![1] ? TOP : BOTTOM, p);
  });
  return lines;
}

/** The winning road from the first rail to the last. */
function trace(path: number[], side: Side) {
  const way = [...path].reverse();
  return [ashore(way[0]!, side)[0]!, ...way.map((i) => up(SPOTS[i]!)), ashore(way[way.length - 1]!, side).at(-1)!];
}

const Token = ({ owner }: { owner: "you" | "ai" }) => (
  <svg viewBox={`0 0 100 ${HEX}`} className={s.token} aria-hidden>
    <TileShape owner={owner} />
  </svg>
);

export function SpanGame({ seed, onFinish }: GameViewProps) {
  const [tips, setTips] = useFirstTime("span");
  const setup = useMemo(() => createSetup(seed), [seed]);
  const [board, setBoard] = useState<Board>(setup.board);
  const [turn, setTurn] = useState<Side>(YOU);
  const [last, setLast] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [bursts, burst] = useBursts();
  const start = useRef(0);
  const finished = useRef(false);

  useEffect(() => {
    start.current = performance.now();
  }, []);

  const won = winner(board);
  const over = won !== null;
  const outcome = over ? scoreGame(board) : null;
  useDuelEndSound(outcome?.result);
  const path = useMemo(() => (won ? (winningPath(board, won) ?? []) : []), [board, won]);
  const lines = useMemo(() => road(board), [board]);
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
    const [x, y] = SPOTS[i]!;
    burst({ x: ((x + PAD) / WIDTH) * 100, y: ((y + PAD) / HEIGHT) * 100, tone: "good", sparks: 8, spread: 46 });
  };

  useAiTurn(turn === AI && !over, () => put(board, aiMove(board, setup.aiSeed, "normal"), AI), 600, board);

  const finish = useCallback(() => {
    if (finished.current || !outcome) return;
    finished.current = true;
    onFinish({ score: outcome.points, rounds: [{ quality: outcome.quality, points: outcome.points }], durationMs: Math.round(performance.now() - start.current) });
  }, [outcome, onFinish]);

  const used = stonesOf(board, YOU);

  return (
    <div className={`${d.game} ${s.game}`}>
      {tips && <FirstTimeTips tips={SPAN_TIPS} onClose={() => setTips(false)} />}
      <GameHud round={moves} label="Moves" prompt={<DuelPrompt over={over} result={outcome?.result} turn={turn === YOU ? "you" : "ai"} text={over ? (won === YOU ? "Your road is through" : "The computer got across") : youNeed === 1 ? "One more hex links you" : aiNeed === 1 ? "Block it now" : undefined} />} score={outcome?.points ?? 0} />
      <DuelTally
        you={youNeed === Infinity ? "–" : youNeed}
        ai={aiNeed === Infinity ? "–" : aiNeed}
        youLabel="You need"
        aiLabel="It needs"
        turn={over ? "over" : turn === YOU ? "you" : "ai"}
        youMark={<Token owner="you" />}
        aiMark={<Token owner="ai" />}
        bar={Number.isFinite(youNeed) && Number.isFinite(aiNeed) && youNeed + aiNeed ? aiNeed / (youNeed + aiNeed) : won === YOU ? 1 : 0}
      />
      <div className={d.boardWrap}>
        <div className={s.board} data-testid="span" data-turn={over ? "over" : turn === YOU ? "you" : "ai"}>
          <svg className={s.base} viewBox={VIEW} aria-hidden>
            <Base spots={SPOTS} rails={RAILS} />
          </svg>
          {board.map((v, i) => {
            const [x, y] = SPOTS[i]!;
            const [r, c] = rc(i);
            const free = v === 0 && turn === YOU && !over;
            const owner = v === YOU ? "you" : v === AI ? "ai" : v === GOLD ? "gold" : undefined;
            const step = path.indexOf(i);
            return (
              <button
                key={i}
                type="button"
                className={s.hex}
                data-cell={i}
                data-legal={free || undefined}
                data-owner={owner}
                data-path={step >= 0 || undefined}
                data-last={last === i || undefined}
                disabled={!free}
                onClick={() => tap(i)}
                style={{ left: `${((x - 50 + PAD) / WIDTH) * 100}%`, top: `${((y - HEX / 2 + PAD) / HEIGHT) * 100}%`, width: `${(100 / WIDTH) * 100}%`, height: `${(HEX / HEIGHT) * 100}%`, "--k": path.length - 1 - step } as CSSProperties}
                aria-label={v === YOU ? "Your hex" : v === AI ? "Computer hex" : v === GOLD ? "Gold hex, counts for both" : `Claim row ${r + 1}, column ${c + 1}`}
              >
                <svg viewBox={`0 0 100 ${HEX}`} aria-hidden>
                  <TileShape owner={owner} tone={(r + 2 * c) % 3} />
                  {last === i && v === AI && !over && <circle cx="50" cy="43" r="40" className={s.mark} />}
                  <HitArea />
                </svg>
              </button>
            );
          })}
          <svg className={s.roads} viewBox={VIEW} aria-hidden>
            <Road lines={lines} />
            {won && path.length > 0 && <Finish side={won === YOU ? "you" : "ai"} points={trace(path, won)} />}
          </svg>
          <Bursts bursts={bursts} />
        </div>
        <DuelBanner result={outcome?.result} sub={over ? (won === YOU ? `Linked with ${used} stones` : "Left to right, it got through") : undefined} />
      </div>
      <div className={s.foot} data-over={over || undefined}>
        <DuelFooter
          over={over}
          onFinish={finish}
          hint="Numbers show the fewest empty hexes each road still needs. Gold counts for both."
          summary={outcome?.result === "win" ? `600 for the win + ${outcome.points - 600} for using ${used} stones` : `40 per hex your road had covered`}
        />
      </div>
      <div className={d.tipsRow}>
        <TipsLink onOpen={() => setTips(true)} />
      </div>
    </div>
  );
}
