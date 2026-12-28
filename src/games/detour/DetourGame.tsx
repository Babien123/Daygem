"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FirstTimeTips, TipsLink, useFirstTime } from "@/games/kit/FirstTimeTips";
import { GameHud } from "@/games/kit/GameHud";
import { DuelBanner, DuelFooter, DuelPrompt, DuelTally, DuelToast, duelStyles as d, useAiTurn, useDuelEndSound } from "@/games/kit/Duel";
import { Pawn, PawnShape } from "@/games/kit/DuelPieces";
import { Bursts, useBursts } from "@/games/kit/Juice";
import type { GameViewProps } from "@/platform/types";
import { aiMove, apply, canPlace, createSetup, distance, type Move, N, pathTo, scoreGame, type State, steps, type Wall, WALLS, wallKey, winner, xy } from "./logic";
import { DETOUR_TIPS } from "./tips";
import { sfx } from "@/platform/sfx";
import s from "./Detour.module.css";

const C = 100;
const joints = Array.from({ length: (N - 1) * (N - 1) }, (_, k) => [k % (N - 1), Math.floor(k / (N - 1))] as const);
const center = (i: number) => [xy(i)[0] * C + C / 2, xy(i)[1] * C + C / 2] as const;

/** A plank standing on the line between the squares: its front, the lit top edge and a nail at each end. */
function Plank({ w, className, by }: { w: Wall; className?: string; by?: string }) {
  const long = 2 * C - 14;
  const [x, y, width, height] = w.o === "h" ? [w.x * C + 7, (w.y + 1) * C - 17, long, 24] : [(w.x + 1) * C - 12, w.y * C + 1, 24, long];
  const nails = w.o === "h" ? [[x + 14, y + 13], [x + width - 14, y + 13]] : [[x + 12, y + 16], [x + 12, y + height - 14]];
  return (
    <g className={`${s.plank} ${className ?? ""}`} data-by={by}>
      <rect className={s.plankShade} x={x + 3} y={y + 12} width={width} height={height} rx="8" />
      <rect className={s.plankLo} x={x} y={y + 7} width={width} height={height} rx="8" />
      <rect className={s.plankB} x={x} y={y} width={width} height={height} rx="8" />
      <rect className={s.plankA} x={x + 3} y={y + 3} width={width - 6} height={w.o === "h" ? 8 : height - 12} rx="4" />
      {nails.map(([cx, cy], k) => (
        <circle key={k} className={s.plankLo} cx={cx} cy={cy} r="3.6" />
      ))}
    </g>
  );
}

export function DetourGame({ seed, onFinish }: GameViewProps) {
  const [tips, setTips] = useFirstTime("detour");
  const setup = useMemo(() => createSetup(seed), [seed]);
  const [st, setSt] = useState<State>(setup.state);
  const [mode, setMode] = useState<"step" | "wall">("step");
  const [orient, setOrient] = useState<"h" | "v">("h");
  const [ghost, setGhost] = useState<Wall | null>(null);
  const [owner, setOwner] = useState<Record<string, "you" | "ai" | "start">>(() => Object.fromEntries(setup.state.walls.map((w) => [wallKey(w), "start"])));
  const [note, setNote] = useState<{ n: number; text: string } | null>(null);
  const [moves, setMoves] = useState(0);
  const [bursts, burst] = useBursts();
  const start = useRef(0);
  const finished = useRef(false);

  useEffect(() => {
    start.current = performance.now();
  }, []);

  const win = winner(st);
  const over = win !== null;
  const outcome = scoreGame(st);
  useDuelEndSound(over ? outcome.result : null);
  const myTurn = st.turn === "you" && !over;
  const targets = useMemo(() => (myTurn ? steps(st) : []), [st, myTurn]);
  const yourPath = useMemo(() => pathTo(st.walls, st.you, "you") ?? [], [st]);
  const aiPath = useMemo(() => pathTo(st.walls, st.ai, "ai") ?? [], [st]);

  const commit = (cur: State, m: Move, by: "you" | "ai") => {
    const next = apply(cur, m);
    setSt(next);
    if (m.kind === "wall") {
      setOwner((o) => ({ ...o, [wallKey(m.wall)]: by }));
      sfx.thud();
      burst({ x: ((m.wall.x + 1) * 100) / N, y: ((m.wall.y + 1) * 100) / N, tone: by === "you" ? "great" : "bad", sparks: 10, spread: 50 });
      const other = by === "you" ? "ai" : "you";
      const before = distance(cur.walls, other === "ai" ? cur.ai : cur.you, other);
      const after = distance(next.walls, other === "ai" ? next.ai : next.you, other);
      if (after > before) setNote({ n: performance.now(), text: by === "you" ? `Its route +${after - before}` : `Your route +${after - before}` });
    } else sfx.place();
  };

  const step = (to: number) => {
    if (!myTurn || !targets.includes(to)) return;
    setMoves((k) => k + 1);
    commit(st, { kind: "step", to }, "you");
  };

  const placeWall = (w: Wall) => {
    if (!myTurn || st.left.you <= 0 || !canPlace(st, w)) {
      sfx.wrong();
      return;
    }
    setGhost(null);
    setMode("step");
    setMoves((k) => k + 1);
    commit(st, { kind: "wall", wall: w }, "you");
  };

  /** Mouse: hover previews, click places. Touch: first tap previews, second tap on the same spot places. */
  const onPoint = (x: number, y: number, pointer: string) => {
    const w: Wall = { x, y, o: orient };
    if (pointer === "mouse" || (ghost && ghost.x === x && ghost.y === y && ghost.o === orient)) placeWall(w);
    else setGhost(w);
  };

  useAiTurn(st.turn === "ai" && !over, () => commit(st, aiMove(st, setup.seed), "ai"), 650, st);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "r" || e.key === "R") {
        setOrient((o) => (o === "h" ? "v" : "h"));
        setGhost((g) => (g ? { ...g, o: g.o === "h" ? "v" : "h" } : g));
      }
      if (e.key === "w" || e.key === "W") setMode((m) => (m === "wall" ? "step" : "wall"));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const finish = useCallback(() => {
    if (finished.current || !over) return;
    finished.current = true;
    onFinish({ score: outcome.points, rounds: [{ quality: outcome.quality, points: outcome.points }], durationMs: Math.round(performance.now() - start.current) });
  }, [over, outcome.points, outcome.quality, onFinish]);

  /** While placing: every joint where a wall of this turn may stand. */
  const free = useMemo(() => {
    if (!myTurn || mode !== "wall") return null;
    const ok = new Set<string>();
    for (let y = 0; y < N - 1; y++) for (let x = 0; x < N - 1; x++) if (canPlace(st, { x, y, o: orient })) ok.add(`${x},${y}`);
    return ok;
  }, [st, myTurn, mode, orient]);

  const [yx, yy] = center(st.you);
  const [ax, ay] = center(st.ai);
  const ghostOk = ghost ? canPlace(st, ghost) && st.left.you > 0 : false;
  const route = (path: number[], from: number) => [from, ...path].map((i) => center(i).join(",")).join(" ");

  return (
    <div className={d.game}>
      {tips && <FirstTimeTips tips={DETOUR_TIPS} onClose={() => setTips(false)} />}
      <GameHud round={moves} label="Moves" prompt={<DuelPrompt over={over} result={outcome.result} turn={st.turn} text={over ? undefined : mode !== "wall" ? "Step or place a wall" : ghost && ghostOk ? "Tap it again to place" : "Tap a gold dot"} />} score={over ? outcome.points : 0} />
      <DuelTally you={yourPath.length} ai={aiPath.length} youLabel="Your route" aiLabel="Its route" turn={over ? "over" : st.turn} youMark={<Pawn side="you" className={s.mark} />} aiMark={<Pawn side="ai" className={s.mark} />} bar={aiPath.length + yourPath.length ? aiPath.length / (aiPath.length + yourPath.length) : 0.5} />
      <div className={d.boardWrap}>
        <div className={s.frame}>
          <svg className={s.board} viewBox={`0 0 ${N * C} ${N * C}`} data-testid="detour-board" data-turn={over ? "over" : st.turn} data-mode={mode}>
            {Array.from({ length: N * N }, (_, i) => {
              const [x, y] = xy(i);
              const t = mode === "step" && targets.includes(i);
              return (
                <g key={i} className={s.sq} data-goal={y === 0 ? "you" : y === N - 1 ? "ai" : undefined} data-on={t || undefined}>
                  <rect className={s.cellLo} x={x * C + 5} y={y * C + 9} width={C - 10} height={C - 10} rx="15" />
                  <rect className={s.cell} x={x * C + 5} y={y * C + 4} width={C - 10} height={C - 12} rx="15" data-cell={i} data-target={t || undefined} onClick={() => step(i)} />
                  <path className={s.lip} d={`M${x * C + 19} ${y * C + 6}H${(x + 1) * C - 19}`} />
                </g>
              );
            })}
            {!over && <polyline className={s.route} data-side="ai" points={route(aiPath, st.ai)} />}
            {!over && <polyline className={s.route} data-side="you" points={route(yourPath, st.you)} />}
            {mode === "step" &&
              targets.map((i) => (
                <g key={i} className={s.dot}>
                  <circle className={s.dotLo} cx={center(i)[0]} cy={center(i)[1] + 3} r="15" />
                  <circle cx={center(i)[0]} cy={center(i)[1] - 1} r="15" />
                </g>
              ))}
            {st.walls.map((w) => (
              <Plank key={wallKey(w)} w={w} className={s.wall} by={owner[wallKey(w)] ?? "start"} />
            ))}
            <Standing at={[ax, ay]} side="ai" won={win === "ai"} />
            <Standing at={[yx, yy]} side="you" won={win === "you"} />
            {mode === "wall" && myTurn && joints.map(([x, y]) => <circle key={`${x},${y}`} className={s.peg} data-free={free?.has(`${x},${y}`) || undefined} cx={(x + 1) * C} cy={(y + 1) * C} r="11" />)}
            {ghost && mode === "wall" && <Plank w={ghost} className={s.ghost} by={ghostOk ? "you" : "bad"} />}
            {mode === "wall" &&
              myTurn &&
              joints.map(([x, y]) => (
                <circle
                  key={`${x},${y}`}
                  className={s.joint}
                  cx={(x + 1) * C}
                  cy={(y + 1) * C}
                  r="46"
                  data-joint={`${x},${y}`}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setGhost({ x, y, o: orient })}
                  onPointerUp={(e) => onPoint(x, y, e.pointerType)}
                />
              ))}
          </svg>
          <Bursts bursts={bursts} />
        </div>
        <DuelToast note={note} />
        <DuelBanner result={over ? outcome.result : null} sub={over ? (win === "you" ? "You made it across" : "The computer got there first") : undefined} />
      </div>
      {!over && (
        <div className={`${d.extra} ${s.controls}`}>
          <button type="button" className={s.modeBtn} data-on={mode === "step" || undefined} onClick={() => (setMode("step"), setGhost(null))} disabled={!myTurn}>
            Step
          </button>
          <button type="button" className={s.modeBtn} data-on={mode === "wall" || undefined} data-testid="detour-wall-mode" onClick={() => setMode("wall")} disabled={!myTurn || st.left.you <= 0} aria-label={`Wall, ${st.left.you} left`}>
            Wall <span className={s.walls}>{Array.from({ length: WALLS }, (_, k) => <i key={k} data-used={k >= st.left.you || undefined} />)}</span>
          </button>
          <button type="button" className={s.rotate} data-testid="detour-rotate" disabled={!myTurn || mode !== "wall"} onClick={() => (setOrient(orient === "h" ? "v" : "h"), setGhost((g) => (g ? { ...g, o: g.o === "h" ? "v" : "h" } : g)))} aria-label="Turn the wall">
            <i className={s.turnIcon} data-o={orient} /> Turn
          </button>
          <span className={s.aiWalls}>
            Computer walls <span className={s.walls} data-side="ai">{Array.from({ length: WALLS }, (_, k) => <i key={k} data-used={k >= st.left.ai || undefined} />)}</span>
          </span>
        </div>
      )}
      <DuelFooter
        over={over}
        onFinish={finish}
        hint={mode === "wall" ? "Tap a gold dot to preview, tap again to place. R turns it." : "Gold dots: your shortest route. Pink: the computer's."}
        summary={outcome.result === "win" ? `600 + ${outcome.points - 600} for walls kept and its distance left` : `45 per row you advanced`}
      />
      <div className={d.tipsRow}>
        <TipsLink onOpen={() => setTips(true)} />
      </div>
    </div>
  );
}

/** A pawn on the board. It hops each time its square changes, and jumps for joy when it is across. */
function Standing({ at: [x, y], side, won }: { at: readonly [number, number]; side: "you" | "ai"; won: boolean }) {
  return (
    <g className={s.pawn} data-side={side} data-testid={side === "you" ? "detour-you" : undefined} style={{ transform: `translate(${x}px, ${y}px)` }}>
      <g key={`${x},${y}`} className={s.hop} data-won={won || undefined}>
        <g transform="translate(-36 -53) scale(1.5)">
          <PawnShape side={side} />
        </g>
      </g>
    </g>
  );
}
