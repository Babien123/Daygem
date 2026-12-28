"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DuelBanner, DuelFooter, DuelPrompt, DuelTally, duelStyles as d, useAiTurn, useDuelEndSound } from "@/games/kit/Duel";
import { FirstTimeTips, TipsLink, useFirstTime } from "@/games/kit/FirstTimeTips";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { Corner, Marble, Stone, TurnArrow } from "./Corner";
import { AI, aiMove, type Board, createSetup, EMPTY, N, result, rotate, scoreGame, type Side, STONE, type Twist, xy, YOU } from "./logic";
import { TWIST_TIPS } from "./tips";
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
  /** The arrow under the pointer: its corner leans that way. */
  const [peek, setPeek] = useState<Twist | null>(null);
  const [bursts, burst] = useBursts();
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
    const [x, y] = xy(i);
    burst({ x: 7 + ((x + 0.5) / N) * 86, y: 7 + ((y + 0.5) / N) * 86, tone: "good", sparks: 7, spread: 40 });
  };

  const twist = (t: Twist) => {
    if (turn !== YOU || placed === null || spin) return;
    setMoves((m) => m + 1);
    setPeek(null);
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
      <GameHud round={moves} label="Moves" prompt={<DuelPrompt over={over} result={outcome.result} turn={turn === YOU ? "you" : "ai"} text={prompt} />} score={over ? outcome.points : 0} />
      <DuelTally you={board.filter((v) => v === YOU).length} ai={board.filter((v) => v === AI).length} turn={over ? "over" : turn === YOU ? "you" : "ai"} youMark={<span className={s.mark}><Marble side="you" /></span>} aiMark={<span className={s.mark}><Marble side="ai" /></span>} bar={false} />
      <div className={d.boardWrap}>
        <div className={s.board} data-testid="twist-board" data-turn={over ? "over" : spin || aiPending ? "busy" : turn === YOU ? (placed === null ? "place" : "twist") : "ai"}>
          {[0, 1, 2, 3].map((q) => (
            <Corner key={q} spin={spin?.q === q ? spin.dir : undefined} lean={canTwist && peek?.q === q ? peek.dir : undefined} data-q={q}
              over={
                canTwist &&
                ([-1, 1] as const).map((dir) => (
                  <button
                    key={dir}
                    type="button"
                    className={s.arrow}
                    data-dir={dir === 1 ? "cw" : "ccw"}
                    data-testid={`twist-${q}-${dir === 1 ? "cw" : "ccw"}`}
                    onClick={() => twist({ q, dir })}
                    onPointerEnter={() => setPeek({ q, dir })}
                    onPointerLeave={() => setPeek(null)}
                    onFocus={() => setPeek({ q, dir })}
                    onBlur={() => setPeek(null)}
                    aria-label={`Turn corner ${q + 1} ${dir === 1 ? "clockwise" : "anticlockwise"}`}
                  >
                    <TurnArrow q={q} dir={dir} />
                  </button>
                ))
              }
            >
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
                    style={over && res.line.includes(i) ? ({ "--k": res.line.indexOf(i) } as CSSProperties) : undefined}
                    onClick={() => tapHole(i)}
                    disabled={turn !== YOU || over || !!spin || !(v === EMPTY || placed === i)}
                    aria-label={v === YOU ? (placed === i ? "Your new marble (tap to take back)" : "Your marble") : v === AI ? "Computer marble" : v === STONE ? "Stone" : "Empty hole"}
                  >
                    {(v === YOU || v === AI) && <Marble side={v === YOU ? "you" : "ai"} fresh={lastAt === i} held={placed === i && !spin} />}
                    {v === STONE && <Stone />}
                  </button>
                );
              })}
            </Corner>
          ))}
          <Bursts bursts={bursts} />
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
