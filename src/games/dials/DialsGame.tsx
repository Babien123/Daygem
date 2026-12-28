"use client";

import { type CSSProperties, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createDials, mod, ROUND_MS, ROUNDS, ROWS, rowOk, rowsAt, scoreRound, solved } from "./logic";
import s from "./Dials.module.css";

type Phase = "play" | "solved" | "missed";

export function DialsGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createDials(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("play");
  const r = rounds[index]!;
  /** Unbounded turn count per dial (so the letters can spin smoothly either way); the top row shows ring[turn mod n]. */
  const [turns, setTurns] = useState<number[]>(r.start);
  const [shown, setShown] = useState(index);
  const [focus, setFocus] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const drag = useRef<{ dial: number; y: number; id: number } | null>(null);
  const [bursts, burst] = useBursts();

  // New round: reset during render so the old lock never flashes.
  if (shown !== index) {
    setShown(index);
    setTurns(r.start);
    setFocus(0);
  }

  const turnsRef = useRef(turns);
  turnsRef.current = turns;
  const rows = rowsAt(r.rings, turns);
  const okRows = rows.map(rowOk);

  const finishRound = useCallback(
    (ok: boolean, t: number[]) => {
      if (answersRef.current.length > index) return;
      const a = scoreRound(ok, performance.now() - shownAt.current, streakOf(answersRef.current, (x) => x.solved), ok ? rowsAt(r.rings, t) : r.words);
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase(ok ? "solved" : "missed");
      if (ok) {
        burst({ x: 50, y: 50, tone: a.multiplier >= 1.3 || a.speed > 60 ? "great" : "good", sparks: 18, spread: 110 });
        window.setTimeout(() => sfx.solved(), 160);
      } else {
        // Spin every dial home the short way, so the answer clicks into place.
        setTurns(t.map((x, c) => {
          const n = r.rings[c]!.length;
          const d = mod(x, n);
          return d <= n / 2 ? x - d : x + (n - d);
        }));
      }
    },
    [r, burst, index],
  );

  const turn = useCallback(
    (dial: number, by: 1 | -1) => {
      if (phase !== "play" || answersRef.current.length > index) return;
      setFocus(dial);
      const cur = turnsRef.current;
      const t = cur.map((x, c) => (c === dial ? x + by : x));
      turnsRef.current = t;
      setTurns(t);
      const before = rowsAt(r.rings, cur).filter(rowOk).length;
      const after = rowsAt(r.rings, t).filter(rowOk).length;
      if (solved(r.rings, t)) finishRound(true, t);
      else if (after > before) sfx.coin();
      else sfx.tick();
    },
    [phase, index, r, finishRound],
  );

  const timeoutRef = useRef(() => {});
  timeoutRef.current = () => {
    if (phase === "play") finishRound(false, turns);
  };
  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    const id = window.setTimeout(() => timeoutRef.current(), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index]);

  const next = useCallback(() => {
    if (phase === "play") return;
    if (index + 1 < ROUNDS) {
      setPhase("play");
      setIndex(index + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    onFinish({
      score: sumPoints(all),
      rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
      durationMs: Math.round(performance.now() - gameStart.current),
      perfect: all.every((a) => a.solved),
    });
  }, [phase, index, onFinish]);

  useEffect(() => {
    if (phase === "play") return;
    const id = window.setTimeout(next, phase === "solved" ? 1900 : 3400);
    return () => window.clearTimeout(id);
  }, [phase, next]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (phase !== "play") {
        if (e.key === "Enter") next();
        return;
      }
      const n = r.rings.length;
      if (e.key === "ArrowLeft") return void (e.preventDefault(), setFocus((f) => mod(f - 1, n)));
      if (e.key === "ArrowRight") return void (e.preventDefault(), setFocus((f) => mod(f + 1, n)));
      if (e.key === "ArrowUp") return void (e.preventDefault(), turn(focus, 1));
      if (e.key === "ArrowDown") return void (e.preventDefault(), turn(focus, -1));
      if (/^[1-5]$/.test(e.key) && Number(e.key) <= n) setFocus(Number(e.key) - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, next, r, focus, turn]);

  // Drag a dial up or down: one click per ~0.6 of a letter's height.
  const onDown = (dial: number) => (e: React.PointerEvent<HTMLDivElement>) => {
    if (phase !== "play" || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { dial, y: e.clientY, id: e.pointerId };
    setFocus(dial);
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const cell = e.currentTarget.getBoundingClientRect().height / 4;
    const dy = e.clientY - d.y;
    if (Math.abs(dy) < cell * 0.6) return;
    d.y = e.clientY;
    turn(d.dial, dy < 0 ? 1 : -1);
  };
  const onUp = () => {
    drag.current = null;
  };

  const a = phase !== "play" ? answers[index] : undefined;
  let prompt: ReactNode = "Make all three rows words";
  if (a?.solved) prompt = <PointsLine points={a.points} parts={["100 unlocked", ...(a.speed ? [`${a.speed} speed`] : [])]} multiplier={a.multiplier} />;
  else if (a) prompt = <Miss>{r.words.join(" · ")}</Miss>;

  const need = r.rings.map((ring, c) => mod(-turns[c]!, ring.length));

  return (
    <div className={s.game} data-testid="dials" data-phase={phase} data-round={index} data-need={need.join(",")}>
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={sumPoints(answers)} timer={phase === "play" ? { key: `d${index}`, ms: ROUND_MS, tone: "accent" } : null} />

      <div className={k.duo}>
        <div className={`${k.stage} ${s.stage}`} data-state={phase}>
          <div className={s.lock} key={`r${index}`} style={{ "--dials": r.rings.length } as CSSProperties}>
            <svg className={s.shackle} viewBox="0 0 200 130" aria-hidden>
              <defs>
                <linearGradient id="dials-steel" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#5a6bb4" />
                  <stop offset="0.16" stopColor="#5a6bb4" stopOpacity="0" />
                  <stop offset="0.32" stopColor="#5a6bb4" stopOpacity="0.5" />
                  <stop offset="0.72" stopColor="#5a6bb4" stopOpacity="0.1" />
                  <stop offset="1" stopColor="#5a6bb4" />
                </linearGradient>
              </defs>
              <path d="M34 130 V78 A66 66 0 0 1 166 78 V130" stroke="#3a3f96" strokeWidth="28" transform="translate(0 4)" />
              {/* Light steel, and its shading on top: phones that force dark pages turn light stops in a gradient black. */}
              <path d="M34 130 V78 A66 66 0 0 1 166 78 V130" stroke="#f2f5ff" strokeWidth="25" />
              <path d="M34 130 V78 A66 66 0 0 1 166 78 V130" stroke="url(#dials-steel)" strokeWidth="25" />
              <path d="M27 112 V78 A73 73 0 0 1 92 6" stroke="#fff" strokeWidth="3.4" opacity="0.85" />
            </svg>
            <div className={s.body}>
              <div className={s.arrows}>
                {r.rings.map((_, c) => (
                  <button key={c} type="button" className={s.turn} onClick={() => turn(c, 1)} disabled={phase !== "play"} aria-label={`Turn dial ${c + 1} up`} data-testid={`dials-up-${c}`}>
                    <svg viewBox="0 0 20 12" aria-hidden><path d="M3 10 L10 3 L17 10" /></svg>
                  </button>
                ))}
              </div>
              <div className={s.drums}>
                {r.rings.map((ring, c) => {
                  const t = turns[c]!;
                  const n = ring.length;
                  const cells = [];
                  for (let abs = t - 2; abs <= t + ROWS + 1; abs++) {
                    const row = abs - t;
                    cells.push(
                      <span
                        key={abs}
                        className={s.cell}
                        data-row={row >= 0 && row < ROWS ? row : undefined}
                        data-ok={(row >= 0 && row < ROWS && okRows[row]) || undefined}
                        style={{ transform: `translateY(calc(${row + 0.5} * var(--cell)))`, ["--c" as string]: c }}
                      >
                        {ring[mod(abs, n)]}
                      </span>,
                    );
                  }
                  return (
                    <div
                      key={c}
                      className={s.window}
                      data-focus={(focus === c && phase === "play") || undefined}
                      onPointerDown={onDown(c)}
                      onPointerMove={onMove}
                      onPointerUp={onUp}
                      onPointerCancel={onUp}
                      role="img"
                      aria-label={`Dial ${c + 1}: ${[0, 1, 2].map((row) => ring[mod(t + row, n)]).join(", ")}`}
                    >
                      {cells}
                    </div>
                  );
                })}
                {/* A row that spells a word is framed in green glass, right across the lock. */}
                {okRows.map((ok, i) => (
                  <span key={i} className={s.band} data-ok={ok || undefined} style={{ ["--row" as string]: i }} aria-hidden />
                ))}
              </div>
              <div className={s.arrows}>
                {r.rings.map((_, c) => (
                  <button key={c} type="button" className={s.turn} onClick={() => turn(c, -1)} disabled={phase !== "play"} aria-label={`Turn dial ${c + 1} down`} data-testid={`dials-down-${c}`}>
                    <svg viewBox="0 0 20 12" aria-hidden><path d="M3 2 L10 9 L17 2" /></svg>
                  </button>
                ))}
              </div>
            </div>
          </div>
          <Bursts bursts={bursts} />
        </div>

        <div className={s.side} data-state={phase}>
          <div className={s.readout} aria-live="polite">
            {rows.map((w, i) => (
              <span key={i} className={s.read} data-ok={okRows[i] || undefined} data-testid="dials-row">
                <i className={s.lamp} aria-hidden />
                {w}
              </span>
            ))}
          </div>
          {phase === "play" ? (
            <button type="button" className={`${k.quiet} ${s.reveal}`} onClick={() => finishRound(false, turns)}>
              Reveal
            </button>
          ) : (
            <button type="button" className={k.next} ref={focusNoScroll} onClick={next}>
              {index + 1 < ROUNDS ? "Next" : "See results"} <span aria-hidden>→</span>
            </button>
          )}
          <p className={`${k.hint} ${s.hint}`}>
            Drag a dial or use its arrows. Rows light up when they spell a word.<span className={k.keys}> Keyboard: ← → to pick a dial, ↑ ↓ to turn it.</span>
          </p>
        </div>
      </div>
    </div>
  );
}
