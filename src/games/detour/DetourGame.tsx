"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FirstTimeTips, TipsLink, useFirstTime } from "@/games/kit/FirstTimeTips";
import { GameHud } from "@/games/kit/GameHud";
import { DuelBanner, DuelFooter, DuelPrompt, DuelTally, DuelToast, duelStyles as d, useAiTurn, useDuelEndSound } from "@/games/kit/Duel";
import type { GameViewProps } from "@/platform/types";
import { aiMove, apply, canPlace, createSetup, distance, type Move, N, pathTo, scoreGame, type State, steps, type Wall, wallKey, winner, xy } from "./logic";
import { DETOUR_TIPS } from "./tips";
import { sfx } from "@/platform/sfx";
import s from "./Detour.module.css";

const C = 100;
const center = (i: number) => [xy(i)[0] * C + C / 2, xy(i)[1] * C + C / 2] as const;

function WallRect({ w, className, by }: { w: Wall; className?: string; by?: string }) {
  const t = 14;
  return w.o === "h" ? (
    <rect className={className} data-by={by} x={w.x * C + 8} y={(w.y + 1) * C - t / 2} width={2 * C - 16} height={t} rx={t / 2} />
  ) : (
    <rect className={className} data-by={by} x={(w.x + 1) * C - t / 2} y={w.y * C + 8} width={t} height={2 * C - 16} rx={t / 2} />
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

  const [yx, yy] = center(st.you);
  const [ax, ay] = center(st.ai);
  const ghostOk = ghost ? canPlace(st, ghost) && st.left.you > 0 : false;
  const route = (path: number[], from: number) => [from, ...path].map((i) => center(i).join(",")).join(" ");

  return (
    <div className={d.game}>
      {tips && <FirstTimeTips tips={DETOUR_TIPS} onClose={() => setTips(false)} />}
      <GameHud round={moves} label="Moves" prompt={<DuelPrompt over={over} result={outcome.result} turn={st.turn} text={over ? undefined : mode === "wall" ? "Place a wall" : "Step or place a wall"} />} score={over ? outcome.points : 0} timer={null} />
      <DuelTally you={yourPath.length} ai={aiPath.length} youLabel="Your route" aiLabel="Its route" turn={over ? "over" : st.turn} youMark={<span className={`${d.mark} ${d.markYou}`} />} aiMark={<span className={`${d.mark} ${d.markAi}`} />} bar={aiPath.length + yourPath.length ? aiPath.length / (aiPath.length + yourPath.length) : 0.5} />
      <div className={d.boardWrap}>
        <svg className={s.board} viewBox={`-10 -10 ${N * C + 20} ${N * C + 20}`} data-testid="detour-board" data-turn={over ? "over" : st.turn} data-mode={mode} onPointerLeave={() => mode === "wall" && setGhost((g) => g)}>
          {Array.from({ length: N * N }, (_, i) => {
            const [x, y] = xy(i);
            const t = mode === "step" && targets.includes(i);
            return (
              <rect
                key={i}
                className={s.cell}
                x={x * C + 6}
                y={y * C + 6}
                width={C - 12}
                height={C - 12}
                rx="14"
                data-cell={i}
                data-goal={y === 0 ? "you" : y === N - 1 ? "ai" : undefined}
                data-target={t || undefined}
                onClick={() => step(i)}
              />
            );
          })}
          {!over && <polyline className={s.route} data-side="ai" points={route(aiPath, st.ai)} />}
          {!over && <polyline className={s.route} data-side="you" points={route(yourPath, st.you)} />}
          {targets.map((i) =>
            mode === "step" ? <circle key={i} className={s.dot} cx={center(i)[0]} cy={center(i)[1]} r="10" /> : null,
          )}
          {st.walls.map((w) => (
            <WallRect key={wallKey(w)} w={w} className={s.wall} by={owner[wallKey(w)] ?? "start"} />
          ))}
          {ghost && mode === "wall" && <WallRect w={ghost} className={s.ghost} by={ghostOk ? "ok" : "bad"} />}
          <g className={s.pawn} data-side="ai" style={{ transform: `translate(${ax}px, ${ay}px)` }}>
            <circle r="30" />
          </g>
          <g className={s.pawn} data-side="you" data-testid="detour-you" style={{ transform: `translate(${yx}px, ${yy}px)` }}>
            <circle r="30" />
          </g>
          {mode === "wall" && myTurn &&
            Array.from({ length: (N - 1) * (N - 1) }, (_, k) => {
              const x = k % (N - 1);
              const y = Math.floor(k / (N - 1));
              return (
                <circle
                  key={k}
                  className={s.joint}
                  cx={(x + 1) * C}
                  cy={(y + 1) * C}
                  r="34"
                  data-joint={`${x},${y}`}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setGhost({ x, y, o: orient })}
                  onPointerUp={(e) => onPoint(x, y, e.pointerType)}
                />
              );
            })}
        </svg>
        <DuelToast note={note} />
        <DuelBanner result={over ? outcome.result : null} sub={over ? (win === "you" ? "You made it across" : "The computer got there first") : undefined} />
      </div>
      {!over && (
        <div className={s.controls}>
          <button type="button" className={s.modeBtn} data-on={mode === "step" || undefined} onClick={() => (setMode("step"), setGhost(null))} disabled={!myTurn}>
            Step
          </button>
          <button type="button" className={s.modeBtn} data-on={mode === "wall" || undefined} data-testid="detour-wall-mode" onClick={() => setMode("wall")} disabled={!myTurn || st.left.you <= 0}>
            Wall <span className={s.walls}>{Array.from({ length: st.left.you }, (_, k) => <i key={k} />)}</span>
          </button>
          {mode === "wall" && (
            <button type="button" className={s.rotate} data-testid="detour-rotate" onClick={() => (setOrient(orient === "h" ? "v" : "h"), setGhost((g) => (g ? { ...g, o: g.o === "h" ? "v" : "h" } : g)))} aria-label="Turn the wall">
              {orient === "h" ? "↔" : "↕"} Turn
            </button>
          )}
          <span className={s.aiWalls}>Computer walls: {st.left.ai}</span>
        </div>
      )}
      <DuelFooter
        over={over}
        onFinish={finish}
        hint={mode === "wall" ? "Tap a joint to preview, tap again to place. R turns it." : "Green dots: your shortest route. Grey: the computer's."}
        summary={outcome.result === "win" ? `600 + ${outcome.points - 600} for walls kept and its distance left` : `45 per row you advanced`}
      />
      <div className={d.tipsRow}>
        <TipsLink onOpen={() => setTips(true)} />
      </div>
    </div>
  );
}
