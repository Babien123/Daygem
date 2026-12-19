"use client";

import { type CSSProperties, Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { FloatText, Sparks } from "@/games/kit/ReactionFx";
import { compactRounds } from "@/games/kit/reaction-kit";
import { comboMultiplier, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { boardBonus, createBoards, layoutAt, scoreTap, SPECS, type Tap } from "./logic";
import s from "./CountUp.module.css";

type Phase = "intro" | "play" | "clear" | "over";
const INKS = ["#ff7a66", "#5cc8ff", "#ffd45c", "#8ef0a0"];
const INTRO_MS = 1100;
const CLEAR_MS = 1500;

interface Fx {
  id: number;
  x: number;
  y: number;
  ok: boolean;
  text: string;
}

export function CountUpGame({ seed, onFinish }: GameViewProps) {
  const boards = useMemo(() => createBoards(seed), [seed]);
  const [bi, setBi] = useState(0);
  const [found, setFound] = useState(0);
  const [phase, setPhase] = useState<Phase>("intro");
  const [rounds, setRounds] = useState<(Tap | RoundOutcome)[]>([]);
  const roundsRef = useRef<(Tap | RoundOutcome)[]>([]);
  const [wrong, setWrong] = useState<{ n: number; k: number } | null>(null);
  const [fx, setFx] = useState<Fx[]>([]);
  const [clearInfo, setClearInfo] = useState<{ ms: number; clean: boolean; bonus: number } | null>(null);
  const [clock, setClock] = useState(0);
  const fxId = useRef(0);
  const streak = useRef(0);
  const mistakes = useRef(0);
  const lastAt = useRef(0);
  const boardStart = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const board = boards[bi]!;
  const layout = layoutAt(board, found);

  const push = (r: Tap | RoundOutcome) => {
    roundsRef.current = [...roundsRef.current, r];
    setRounds(roundsRef.current);
  };

  useEffect(() => {
    scrollGameIntoView(rootRef.current);
    gameStart.current = performance.now();
  }, []);

  // Board intro, then play; after a clear, the next board or the end.
  useEffect(() => {
    if (phase === "intro") {
      sfx.whoosh();
      const id = window.setTimeout(() => {
        boardStart.current = lastAt.current = performance.now();
        mistakes.current = 0;
        setPhase("play");
      }, INTRO_MS);
      return () => window.clearTimeout(id);
    }
    if (phase === "clear") {
      const id = window.setTimeout(() => {
        if (bi + 1 < boards.length) {
          setBi(bi + 1);
          setFound(0);
          setFx([]);
          setPhase("intro");
        } else setPhase("over");
      }, CLEAR_MS);
      return () => window.clearTimeout(id);
    }
    if (phase === "over" && !finished.current) {
      finished.current = true;
      const all = roundsRef.current;
      onFinish({ score: sumPoints(all), rounds: compactRounds(all), durationMs: Math.round(performance.now() - gameStart.current) });
    }
  }, [phase, bi, boards.length, onFinish]);

  // A running stopwatch for the board.
  useEffect(() => {
    if (phase !== "play") return;
    const id = window.setInterval(() => setClock(performance.now() - boardStart.current), 100);
    return () => window.clearInterval(id);
  }, [phase]);

  const tap = useCallback(
    (n: number, pos: number) => {
      if (phase !== "play") return;
      const x = ((pos % board.size) + 0.5) * (100 / board.size);
      const y = (Math.floor(pos / board.size) + 0.5) * (100 / board.size);
      const id = ++fxId.current;
      if (n !== found + 1) {
        if (n <= found) return; // already found: ignore
        streak.current = 0;
        mistakes.current += 1;
        push(scoreTap(false, 0, 0));
        setWrong({ n, k: id });
        setFx((l) => [...l.slice(-5), { id, x, y, ok: false, text: `find ${found + 1}` }]);
        sfx.wrong();
        return;
      }
      const now = performance.now();
      const t = scoreTap(true, now - lastAt.current, streak.current);
      lastAt.current = now;
      streak.current += 1;
      push(t);
      setFx((l) => [...l.slice(-5), { id, x, y, ok: true, text: `+${t.points}` }]);
      sfx.hit(Math.min(5, Math.floor(streak.current / 3)));
      if (found + 1 >= board.count) {
        const bonus = boardBonus(mistakes.current);
        push({ points: bonus, quality: mistakes.current === 0 ? 1 : 0.5 });
        setClearInfo({ ms: now - boardStart.current, clean: mistakes.current === 0, bonus });
        setFound(found + 1);
        setPhase("clear");
        window.setTimeout(() => sfx.solved(), 120);
        return;
      }
      setFound(found + 1);
    },
    [phase, board, found],
  );

  const next = found + 1;
  const prompt =
    phase === "intro" ? (
      "Get ready"
    ) : phase === "play" ? (
      <span className={s.find}>
        Find <b className="num" key={next}>{next}</b>
      </span>
    ) : phase === "clear" ? (
      "Board clear!"
    ) : (
      "Done"
    );

  return (
    <div className={s.game} ref={rootRef}>
      <GameHud round={bi + 1} rounds={SPECS.length} label="Board" prompt={prompt} score={sumPoints(rounds)} timer={null} />
      <div className={s.status}>
        <span className={s.progress} aria-hidden>
          <span className={s.bar} style={{ width: `${(found / board.count) * 100}%` }} />
        </span>
        <span className={`${s.clock} num`}>{phase === "play" ? (clock / 1000).toFixed(1) : clearInfo && phase !== "intro" ? (clearInfo.ms / 1000).toFixed(1) : "0.0"} s</span>
        <span className={s.combo} data-on={streak.current >= 3 || undefined}>
          {streak.current >= 3 ? `×${comboMultiplier(streak.current).toFixed(1)}` : `${found}/${board.count}`}
        </span>
      </div>
      <div className={s.boardWrap}>
        <div
          className={s.grid}
          key={board.style === "shuffle" ? `${bi}-${found}` : bi}
          data-testid="countup-board"
          data-board={bi}
          data-next={next}
          data-phase={phase}
          data-style={board.style}
          data-size={board.size}
          style={{ "--n": board.size } as CSSProperties}
        >
          {layout.map((n, pos) => {
            const c = board.cells[n - 1]!;
            const done = n <= found;
            return (
              <button
                key={n}
                type="button"
                className={s.cell}
                data-n={n}
                data-done={done || undefined}
                data-wrong={wrong?.n === n ? wrong.k : undefined}
                onPointerDown={(e) => {
                  e.preventDefault();
                  tap(n, pos);
                }}
                disabled={phase !== "play"}
                style={{ "--d": `${(pos % 7) * 18}ms` } as CSSProperties}
              >
                <span
                  className={`${s.num} num`}
                  key={wrong?.n === n ? `w${wrong.k}` : "n"}
                  style={board.style === "noisy" && !done ? { color: INKS[c.ink], fontSize: `calc(var(--fs) * ${c.scale})`, rotate: `${c.tilt}deg` } : undefined}
                >
                  {n}
                </span>
              </button>
            );
          })}
          {fx.map((f) => (
            <Fragment key={f.id}>
              {f.ok && <Sparks x={f.x} y={f.y} color="#e07a6a" count={8} spread={44} />}
              <FloatText x={f.x} y={f.y - 6} text={f.text} tone={f.ok ? "good" : "bad"} />
            </Fragment>
          ))}
        </div>
        {phase === "intro" && (
          <div className={s.banner} key={`i${bi}`}>
            <small>Board {bi + 1} of {SPECS.length}</small>1 to {board.count}
            <small>{board.style === "noisy" ? "Ignore the colours" : board.style === "shuffle" ? "It reshuffles after every tap" : "Tap them in order"}</small>
          </div>
        )}
        {phase === "clear" && clearInfo && (
          <div className={s.banner} data-clean={clearInfo.clean || undefined} key={`c${bi}`}>
            <span className="num">{(clearInfo.ms / 1000).toFixed(1)} s</span>
            <small>{clearInfo.clean ? `Clean board · +${clearInfo.bonus}` : `Cleared · +${clearInfo.bonus}`}</small>
          </div>
        )}
      </div>
    </div>
  );
}
