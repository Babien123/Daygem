"use client";

import { type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { audioClock, freqOf, pluck, tone, unlockAudio } from "@/games/kit/audio";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { PointsLine } from "@/games/kit/PointsLine";
import k from "@/games/kit/Stage.module.css";
import { sumPoints } from "@/games/kit/scoring";
import { bell, chip } from "@/games/kit/sound-voices";
import type { GameViewProps } from "@/platform/types";
import { type Answer, createRounds, moveItem, orderAccuracy, ROUNDS, scoreRound, type StairsRound, type Tile, type Voice } from "./logic";
import s from "./Stairs.module.css";

type Phase = "ready" | "sort" | "reveal" | "result";

const HUES = ["#ec6fd6", "#5fc8f0", "#f4b860", "#7fe0c4", "#a58cff", "#f08f6c", "#c9f27a"];
const VOICE_NAME: Record<Voice, string> = { soft: "Soft", pluck: "Pluck", bell: "Bell", chip: "Chip" };
const NOTE_GAP_MS = 520;

function sing(t: Tile, at?: number) {
  const f = freqOf(t.semi);
  if (t.voice === "pluck") pluck(f, { at, dur: 0.45, gain: 0.22 });
  else if (t.voice === "bell") bell(f, { at, dur: 0.9, gain: 0.24 });
  else if (t.voice === "chip") chip(f, { at, dur: 0.32, gain: 0.08 });
  else tone(f, { at, dur: 0.55, gain: 0.32 });
}

function VoiceGlyph({ voice }: { voice: Voice }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
      {voice === "soft" && <path d="M3 12c3-6 6-6 9 0s6 6 9 0" {...p} />}
      {voice === "pluck" && <path d="M3 12h4l3-7 4 14 3-7h4" {...p} />}
      {voice === "bell" && <path d="M7 16c1-2 1-4 1-6a4 4 0 0 1 8 0c0 2 0 4 1 6zM5.5 16h13M11 19h2" {...p} />}
      {voice === "chip" && <path d="M3 16V8h5v8h5V8h5v8h3" {...p} />}
    </svg>
  );
}

export function StairsGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed, difficulty), [seed, difficulty]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [order, setOrder] = useState<number[]>(() => rounds[0]!.tiles.map((t) => t.id));
  const [shown, setShown] = useState(rounds[0]);
  const [lit, setLit] = useState<number | null>(null);
  const [held, setHeld] = useState<number | null>(null);
  const [results, setResults] = useState<Answer[]>([]);
  const [checked, setChecked] = useState<number[] | null>(null);
  const r = rounds[index]!;
  // New round: reset its order during render, so the old tiles never flash.
  if (shown !== r) {
    setShown(r);
    setOrder(r.tiles.map((t) => t.id));
    setChecked(null);
  }
  const rowRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; moved: boolean; pointer: number } | null>(null);
  const timers = useRef<number[]>([]);
  const roundStart = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const tileOf = useCallback((id: number) => r.tiles.find((t) => t.id === id)!, [r]);

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => clearTimers, []);
  const later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms));

  const hear = (id: number) => {
    void unlockAudio().then(() => sing(tileOf(id)));
    setLit(id);
    later(380, () => setLit((x) => (x === id ? null : x)));
  };

  /** Play the tiles left to right, lighting each one. */
  const run = async (ids: readonly number[], round: StairsRound) => {
    clearTimers();
    const c = await unlockAudio();
    const { toAudio } = audioClock(c);
    const zero = performance.now() + 150;
    ids.forEach((id, i) => {
      const t = round.tiles.find((x) => x.id === id)!;
      sing(t, toAudio(zero + i * NOTE_GAP_MS));
      later(150 + i * NOTE_GAP_MS, () => setLit(id));
    });
    later(150 + ids.length * NOTE_GAP_MS, () => setLit(null));
  };

  const start = () => {
    if (!gameStart.current) gameStart.current = performance.now();
    roundStart.current = performance.now();
    setPhase("sort");
    void run(order, r);
  };

  const slotAt = (clientX: number) => {
    const box = rowRef.current?.getBoundingClientRect();
    if (!box) return 0;
    return Math.max(0, Math.min(order.length - 1, Math.floor(((clientX - box.left) / box.width) * order.length)));
  };

  const onDown = (e: ReactPointerEvent<HTMLButtonElement>, id: number) => {
    if (phase !== "sort" || e.button > 0) return;
    drag.current = { id, x: e.clientX, moved: false, pointer: e.pointerId };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    if (!d.moved && Math.abs(e.clientX - d.x) < 8) return;
    if (!d.moved) {
      d.moved = true;
      setHeld(d.id);
      hear(d.id);
    }
    const to = slotAt(e.clientX);
    const from = order.indexOf(d.id);
    if (to !== from) setOrder(moveItem(order, from, to));
  };
  const onUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    drag.current = null;
    setHeld(null);
    if (!d.moved) hear(d.id);
  };
  const onKey = (e: ReactKeyboardEvent<HTMLButtonElement>, id: number) => {
    if (phase !== "sort") return;
    const from = order.indexOf(id);
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const to = from + (e.key === "ArrowLeft" ? -1 : 1);
      if (to < 0 || to >= order.length) return;
      setOrder(moveItem(order, from, to));
      hear(id);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      hear(id);
    }
  };

  const check = () => {
    if (phase !== "sort") return;
    clearTimers();
    const acc = orderAccuracy(order, r);
    const a = scoreRound(acc, performance.now() - roundStart.current);
    setResults((xs) => [...xs, a]);
    setChecked(order);
    setPhase("reveal");
    setLit(null);
    // Show how your order fared, then slide into the real order and play the climb.
    later(1300, () => {
      setOrder(r.answer);
      setPhase("result");
      void run(r.answer, r).then(() => undefined);
    });
  };

  const next = () => {
    clearTimers();
    if (index + 1 >= ROUNDS) {
      if (finished.current) return;
      finished.current = true;
      onFinish({ perfect: results.every((a) => a.perfect), score: sumPoints(results), rounds: results.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
      return;
    }
    const nr = rounds[index + 1]!;
    setIndex(index + 1);
    setPhase("sort");
    setLit(null);
    roundStart.current = performance.now();
    void run(nr.tiles.map((t) => t.id), nr);
  };

  const res = phase === "reveal" || phase === "result" ? results[index] : undefined;
  const rank = (id: number) => r.answer.indexOf(id);
  const n = order.length;
  const stepPx = n <= 4 ? 22 : n <= 5 ? 18 : 14;
  const prompt = res ? (
    <PointsLine points={res.points} parts={[`${res.points - res.exact - res.speed} order`, ...(res.perfect ? [`${res.exact} exact`, `${res.speed} speed`] : [])]} multiplier={1} missText="All the wrong way round" />
  ) : phase === "ready" ? (
    "Sound on"
  ) : (
    "Lowest on the left, highest on the right"
  );

  return (
    <div className={s.game} data-nofx data-testid="stairs">
      <GameHud round={index + 1} rounds={ROUNDS} label="Stair" prompt={prompt} score={sumPoints(results)} timer={null} />
      <div className={s.bar}>
        <span className={s.level}>
          {n} notes{r.mixed ? " · mixed instruments" : ""}
        </span>
        <span className={s.level}>{r.minGap <= 1 ? "Very close" : r.minGap <= 2 ? "Close" : r.minGap <= 3 ? "Near" : "Far apart"}</span>
      </div>

      <div
        className={s.stage}
        data-testid="stairs-stage"
        data-phase={phase}
        data-answer={r.answer.join(",")}
        data-order={order.join(",")}
        data-result={res ? (res.perfect ? "perfect" : res.points > 0 ? "close" : "miss") : undefined}
      >
        <div className={s.row} ref={rowRef} style={{ ["--n" as string]: n, ["--step" as string]: `${stepPx}px` }}>
          {order.map((_, slot) => (
            <span key={`stair${slot}`} className={s.stair} style={{ ["--i" as string]: slot }} aria-hidden />
          ))}
          {r.tiles.map((t) => {
            const slot = order.indexOf(t.id);
            const was = checked ? checked.indexOf(t.id) : -1;
            const state = phase === "reveal" ? (was === rank(t.id) ? "right" : "wrong") : phase === "result" ? (checked && checked.indexOf(t.id) === rank(t.id) ? "right" : "moved") : undefined;
            return (
              <button
                key={t.id}
                type="button"
                className={s.tile}
                style={{ ["--i" as string]: slot, ["--c" as string]: HUES[t.hue % HUES.length] }}
                data-testid={`stairs-tile-${t.id}`}
                data-slot={slot}
                data-lit={lit === t.id || undefined}
                data-held={held === t.id || undefined}
                data-state={state}
                disabled={phase === "ready"}
                aria-label={`Note, ${VOICE_NAME[t.voice].toLowerCase()} sound, place ${slot + 1} of ${n}. Arrow keys move it.`}
                onPointerDown={(e) => onDown(e, t.id)}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                onKeyDown={(e) => onKey(e, t.id)}
              >
                <span className={s.wave} aria-hidden>
                  <span />
                  <span />
                  <span />
                </span>
                {r.mixed && (
                  <span className={s.voice}>
                    <VoiceGlyph voice={t.voice} />
                  </span>
                )}
                {(phase === "reveal" || phase === "result") && <span className={s.rank}>{rank(t.id) + 1}</span>}
              </button>
            );
          })}
          {res?.perfect && phase === "result" && <Spark tone="good" sparks={14} spread={90} />}
        </div>
        <div className={s.axis} aria-hidden>
          <span>low</span>
          <span>high</span>
        </div>

        {phase === "ready" && (
          <button type="button" className={s.start} onClick={start}>
            <span className={s.speaker} aria-hidden>
              ♪
            </span>
            Tap to hear the notes
            <small>Tap a tile to hear it. Drag the tiles so the notes climb from low to high.</small>
          </button>
        )}
      </div>

      <div className={s.controls}>
        <button type="button" className={s.btn} onClick={() => void run(order, r)} disabled={phase === "ready" || phase === "reveal"} data-testid="stairs-play">
          <span aria-hidden>▶</span> Play row
        </button>
        {phase === "result" ? (
          <button type="button" className={k.next} ref={focusNoScroll} onClick={next} data-testid="stairs-next">
            {index + 1 >= ROUNDS ? "See results" : "Next stair"}
          </button>
        ) : (
          <button type="button" className={s.check} onClick={check} disabled={phase !== "sort"} data-testid="stairs-check">
            Check
          </button>
        )}
      </div>
    </div>
  );
}
