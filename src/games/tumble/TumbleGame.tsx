"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { Bursts, ComboMeter, useBursts } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import {
  type Board,
  clear,
  COLS,
  COMBO_MS,
  compactRounds,
  createTumble,
  drop,
  dropTimes,
  filled,
  type Find,
  findWord,
  isTumbleWord,
  positions,
  rescue,
  ROWS,
  scoreWord,
  streakAt,
  surviveBonus,
  TIME_MS,
  touching,
} from "./logic";
import s from "./Tumble.module.css";

type Phase = "play" | "overflow" | "survived";
type Flash = { n: number; kind: "good" | "bad"; text: string };

export function TumbleGame({ seed, onFinish }: GameViewProps) {
  const game = useMemo(() => createTumble(seed), [seed]);
  const times = useMemo(() => dropTimes(game.stream.length), [game]);
  const [board, setBoardState] = useState<Board>(game.initial);
  const boardRef = useRef<Board>(game.initial);
  const setBoard = (b: Board) => {
    boardRef.current = b;
    setBoardState(b);
  };
  const [path, setPathState] = useState<number[]>([]);
  const pathRef = useRef<number[]>([]);
  const setPath = (p: number[]) => {
    pathRef.current = p;
    setPathState(p);
  };
  const [finds, setFinds] = useState<Find[]>([]);
  const findsRef = useRef<Find[]>([]);
  const [flash, setFlash] = useState<Flash | null>(null);
  const [phase, setPhase] = useState<Phase>("play");
  const phaseRef = useRef<Phase>("play");
  const [bonus, setBonus] = useState(0);
  const [newIds, setNewIds] = useState<ReadonlySet<number>>(new Set());
  const spawned = useRef(0);
  const nextId = useRef(10_000);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const boardEl = useRef<HTMLDivElement>(null);
  const drag = useRef<{ startLen: number } | null>(null);
  const [bursts, burst] = useBursts();

  const pos = useMemo(() => positions(board), [board]);
  const letterOf = useMemo(() => new Map(board.flat().map((t) => [t.id, t.ch])), [board]);
  const word = path.map((id) => letterOf.get(id) ?? "").join("");
  const hint = useMemo(() => (phase === "play" ? findWord(board) : null), [board, phase]);
  const count = filled(board);

  const end = useCallback((how: Phase) => {
    if (phaseRef.current !== "play") return;
    phaseRef.current = how;
    setPhase(how);
    setPath([]);
    if (how === "survived") {
      setBonus(surviveBonus(boardRef.current));
      sfx.levelUp();
    } else {
      sfx.timeUp();
    }
  }, []);

  // The clock: drops come on a fixed, time-based schedule; the well overflowing ends the run early.
  useEffect(() => {
    gameStart.current = performance.now();
    const id = window.setInterval(() => {
      if (phaseRef.current !== "play") return;
      const t = Math.max(0, performance.now() - gameStart.current);
      if (t >= TIME_MS) return end("survived");
      const fresh: number[] = [];
      let b = boardRef.current;
      while (spawned.current < times.length && times[spawned.current]! <= t) {
        const r = drop(b, game.stream[spawned.current]!, ++nextId.current);
        spawned.current++;
        if (!r) {
          setBoard(b);
          return end("overflow");
        }
        b = r.board;
        fresh.push(nextId.current);
      }
      if (fresh.length) {
        setBoard(b);
        setNewIds(new Set(fresh));
        sfx.blip(Math.min(1, filled(b) / (COLS * ROWS)));
      }
    }, 80);
    return () => window.clearInterval(id);
  }, [game, times, end]);

  const submit = useCallback(() => {
    const p = pathRef.current;
    if (phaseRef.current !== "play" || !p.length) return;
    const letters = new Map(boardRef.current.flat().map((t) => [t.id, t.ch]));
    const w = p.map((id) => letters.get(id) ?? "").join("");
    if (w.length < 3) {
      setFlash({ n: performance.now(), kind: "bad", text: "Three letters at least" });
      sfx.wrong();
      setPath([]);
      return;
    }
    if (!isTumbleWord(w)) {
      setFlash({ n: performance.now(), kind: "bad", text: `${w} isn't in our word list` });
      sfx.wrong();
      setPath([]);
      return;
    }
    const now = performance.now() - gameStart.current;
    const f = scoreWord(w, now, streakAt(findsRef.current, now));
    findsRef.current = [...findsRef.current, f];
    setFinds(findsRef.current);
    const ps = positions(boardRef.current);
    const cs = p.map((id) => ps.get(id)!);
    const cx = cs.reduce((t, c) => t + c.col + 0.5, 0) / cs.length;
    const cy = cs.reduce((t, c) => t + c.row + 0.5, 0) / cs.length;
    burst({ x: (cx / COLS) * 100, y: 100 - (cy / ROWS) * 100, tone: w.length >= 5 ? "great" : "good", sparks: 8 + w.length * 2, spread: 40 + w.length * 10, label: `+${f.points}` });
    const cleared = clear(boardRef.current, new Set(p));
    // A big clear can leave letters that spell nothing: top the well up so there is always a word to find.
    const saved = rescue(cleared, nextId.current + 1);
    if (saved) {
      nextId.current += saved.ids.length;
      setNewIds(new Set(saved.ids));
    }
    setBoard(saved?.board ?? cleared);
    setPath([]);
    setFlash({ n: performance.now(), kind: "good", text: w });
    sfx.thud();
  }, [burst]);

  /** Tile under the pointer. `inner` only counts the middle of a cell, so diagonal drags don't clip a neighbour. */
  const tileAt = (x: number, y: number, inner: boolean): number | null => {
    const el = boardEl.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const fx = ((x - r.left) / r.width) * COLS;
    const fy = ((r.bottom - y) / r.height) * ROWS;
    const col = Math.floor(fx);
    const row = Math.floor(fy);
    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return null;
    if (inner && Math.hypot(fx - col - 0.5, fy - row - 0.5) > 0.4) return null;
    return boardRef.current[col]?.[row]?.id ?? null;
  };

  const press = useCallback(
    (id: number) => {
      if (phaseRef.current !== "play") return;
      const p = pathRef.current;
      const ps = positions(boardRef.current);
      const last = p[p.length - 1];
      if (last === id && p.length >= 3) return submit();
      const at = p.indexOf(id);
      if (at >= 0) setPath(p.slice(0, at + 1));
      else if (last !== undefined && p.length < 5 && touching(ps.get(last)!, ps.get(id)!)) setPath([...p, id]);
      else setPath([id]);
      sfx.select(pathRef.current.length - 1);
    },
    [submit],
  );

  const onDown = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    // Prefer the tile actually under the finger (it may still be falling), else the grid cell.
    const hit = (e.target as HTMLElement).closest?.("[data-id]")?.getAttribute("data-id");
    const id = hit ? Number(hit) : tileAt(e.clientX, e.clientY, false);
    if (id === null || !positions(boardRef.current).has(id)) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    press(id);
    drag.current = { startLen: pathRef.current.length };
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current || phaseRef.current !== "play") return;
    const id = tileAt(e.clientX, e.clientY, true);
    if (id === null) return;
    const p = pathRef.current;
    if (p[p.length - 1] === id) return;
    if (p[p.length - 2] === id) {
      setPath(p.slice(0, -1));
      sfx.back();
      return;
    }
    const ps = positions(boardRef.current);
    if (p.includes(id) || p.length >= 5 || !p.length || !touching(ps.get(p[p.length - 1]!)!, ps.get(id)!)) return;
    setPath([...p, id]);
    sfx.select(p.length);
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (d && pathRef.current.length > d.startLen && pathRef.current.length >= 3) submit();
  };

  const done = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const all = findsRef.current;
    const rounds = all.length ? compactRounds(all) : [{ points: 0, quality: 0 }];
    if (bonus) rounds.push({ points: bonus, quality: 1 });
    onFinish({ score: sumPoints(all) + bonus, rounds, durationMs: Math.round(performance.now() - gameStart.current) });
  }, [onFinish, bonus]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (phase !== "play") {
        if (e.key === "Enter") done();
        return;
      }
      if (e.key === "Enter") return void (e.preventDefault(), submit());
      if (e.key === "Backspace") return void (e.preventDefault(), setPath(pathRef.current.slice(0, -1)));
      if (e.key === "Escape") return void setPath([]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, submit, done]);

  // Combo meter empties when the window after the last word has passed.
  const [comboLive, setComboLive] = useState(false);
  useEffect(() => {
    if (!finds.length) return;
    setComboLive(true);
    const id = window.setTimeout(() => setComboLive(false), Math.max(0, finds[finds.length - 1]!.at + COMBO_MS - (performance.now() - gameStart.current)));
    return () => window.clearTimeout(id);
  }, [finds]);
  const last = finds[finds.length - 1];
  const streak = last && comboLive ? streakAt(finds, last.at) : 0;

  const valid = word.length >= 3 && isTumbleWord(word);
  let prompt: ReactNode = "Trace words before the well fills up";
  if (phase === "overflow") prompt = <Miss>The well overflowed</Miss>;
  else if (phase === "survived") prompt = <span className={s.good}>You held out!</span>;
  else if (word)
    prompt = (
      <span className={s.typed} data-valid={valid || undefined}>
        {[...word].map((ch, i) => (
          <span key={i} className={k.tile} data-tone={valid ? "good" : "near"}>
            {ch}
          </span>
        ))}
      </span>
    );
  else if (flash?.kind === "bad") prompt = <Miss key={flash.n}>{flash.text}</Miss>;
  else if (flash && last) prompt = <PointsLine points={last.points} parts={[`${last.base} for ${last.word.length} letters`]} multiplier={last.multiplier} />;

  const danger = count >= COLS * ROWS - 6;
  const pts = path.map((id) => pos.get(id)).filter((p): p is NonNullable<typeof p> => !!p);
  // A bridge of light from each letter to the next. It stops short of the letters, so they stay easy to read.
  const bridges = pts
    .slice(1)
    .map((b, i) => {
      const a = pts[i]!;
      const between = (t: number) => `${(a.col + (b.col - a.col) * t) * 10 + 5} ${(ROWS - a.row - (b.row - a.row) * t) * 10 - 5}`;
      return `M${between(0.31)}L${between(0.69)}`;
    })
    .join("");
  const tip = pts[pts.length - 1];

  return (
    <div className={s.game} data-testid="tumble" data-phase={phase === "play" ? "play" : "over"} data-hint={hint?.join(",") ?? ""} data-filled={count}>
      <GameHud round={finds.length} label="Words" prompt={prompt} score={sumPoints(finds) + bonus} timer={phase === "play" ? { key: "tumble", ms: TIME_MS, tone: "accent" } : null} />

      <div className={`${k.duo} ${s.play}`}>
        <div className={k.fit} style={{ ["--ratio" as string]: 0.862 }}>
          <div className={`${k.stage} ${s.well}`} data-danger={(danger && phase === "play") || undefined} data-phase={phase}>
            {/* The fuller the well, the redder it gets at the top. */}
            <span className={s.heat} style={{ opacity: Math.min(1, Math.max(0, (count - 20) / 18)) }} aria-hidden />
            <span className={s.glass} aria-hidden />
            <div ref={boardEl} className={s.grid} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
              <span className={s.rim} aria-hidden />
              {board.map((c, col) =>
                c.map((t, row) => {
                  const sel = path.indexOf(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      className={s.tile}
                      data-sel={sel >= 0 || undefined}
                      data-valid={(sel >= 0 && valid) || undefined}
                      data-new={newIds.has(t.id) || undefined}
                      data-id={t.id}
                      data-letter={t.ch}
                      data-col={col}
                      data-row={row}
                      style={{ ["--col" as string]: col, ["--row" as string]: row, ["--fall" as string]: ROWS + 0.4 - row }}
                      onClick={(e) => e.detail === 0 && press(t.id)}
                      tabIndex={phase === "play" ? 0 : -1}
                      aria-label={t.ch}
                    >
                      <span className={`${k.tile} ${s.face}`} data-tone={sel < 0 ? "hero" : valid ? "good" : "near"} data-on={sel >= 0 || undefined}>
                        {t.ch}
                      </span>
                    </button>
                  );
                }),
              )}
              <svg className={s.trace} viewBox={`0 0 ${COLS * 10} ${ROWS * 10}`} preserveAspectRatio="none" data-valid={valid || undefined} aria-hidden>
                <path d={bridges} className={s.halo} />
                <path d={bridges} className={s.core} />
                {tip && <circle cx={tip.col * 10 + 8.2} cy={(ROWS - tip.row) * 10 - 1.8} r="1.1" />}
              </svg>
              <Bursts bursts={bursts} />
            </div>
          </div>
        </div>

        {phase !== "play" ? (
          <div className={s.over}>
            <p className={s.sum}>
              <b className="num">{finds.length}</b> word{finds.length === 1 ? "" : "s"}
            </p>
            {bonus > 0 && (
              <p className={k.chip}>
                Survival bonus <b className="num">+{bonus}</b>
              </p>
            )}
            <button type="button" className={k.next} onClick={done} ref={focusNoScroll}>
              See results <span aria-hidden>→</span>
            </button>
          </div>
        ) : (
          <div className={s.side}>
            <ul className={s.found} aria-label="Words found">
              {finds
                .slice(-12)
                .reverse()
                .map((f) => (
                  <li key={f.at} data-long={f.word.length >= 5 || undefined}>
                    {f.word}
                  </li>
                ))}
            </ul>
            <ComboMeter streak={streak} multiplier={last?.multiplier ?? 1} />
            <div className={s.controls}>
              <button type="button" className={k.quiet} onClick={() => setPath([])} disabled={!path.length}>
                Clear
              </button>
              <button type="button" className={`${k.next} ${s.enter}`} onClick={submit} disabled={path.length < 3}>
                Enter
              </button>
            </div>
            <p className={`${k.hint} ${s.hint}`}>Drag across letters that touch, or tap them one by one. Three to five letters.</p>
          </div>
        )}
      </div>
    </div>
  );
}
