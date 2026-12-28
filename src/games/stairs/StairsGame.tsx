"use client";

import { type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { type HueId, paint } from "@/components/play/palette";
import { audioClock, freqOf, pluck, tone, unlockAudio } from "@/games/kit/audio";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import { Glyph, sound, SoundStart } from "@/games/kit/sound-kit";
import { bell, chip } from "@/games/kit/sound-voices";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps } from "@/platform/types";
import { type Answer, createRounds, moveItem, orderAccuracy, ROUNDS, scoreRound, type StairsRound, type Tile, type Voice } from "./logic";
import { Sky } from "./Sky";
import s from "./Stairs.module.css";

type Phase = "ready" | "sort" | "reveal" | "result";

/** A colour for each card. It says nothing about the pitch. */
const HUES: HueId[] = ["pink", "ice", "gold", "teal", "violet", "orange", "lime"];
/** Names of the notes, from A up. */
const NAMES = ["A", "A♯", "B", "C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯"];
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
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg className={s.voice} viewBox="0 0 24 24" aria-hidden>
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
  /** `grab` is how far from the card's left edge the finger took hold of it. */
  const drag = useRef<{ id: number; x: number; moved: boolean; pointer: number; grab: number } | null>(null);
  const timers = useRef<number[]>([]);
  const roundStart = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const tileOf = useCallback((id: number) => r.tiles.find((t) => t.id === id)!, [r]);

  // The button stands on its new step at once, so a quick finger never misses it. Only the card inside glides there.
  const buttons = useRef(new Map<number, HTMLButtonElement>());
  const stood = useRef(new Map<number, { left: number; top: number }>());
  useLayoutEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (const [id, el] of buttons.current) {
      const { left, top } = el.getBoundingClientRect();
      const from = stood.current.get(id);
      stood.current.set(id, { left, top });
      if (!from || still || id === held || (Math.abs(from.left - left) < 1 && Math.abs(from.top - top) < 1)) continue;
      el.firstElementChild?.animate([{ transform: `translate(${from.left - left}px, ${from.top - top}px)` }, { transform: "translate(0, 0)" }], { duration: 240, easing: "cubic-bezier(0.3, 1.2, 0.5, 1)", composite: "add" });
    }
  }, [order, held]);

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
    drag.current = { id, x: e.clientX, moved: false, pointer: e.pointerId, grab: e.clientX - e.currentTarget.getBoundingClientRect().left };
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
    // The card follows the finger; the others make room.
    const row = rowRef.current?.getBoundingClientRect();
    if (row) e.currentTarget.style.setProperty("--x", `${Math.max(-8, Math.min(row.width - e.currentTarget.offsetWidth + 8, e.clientX - row.left - d.grab))}px`);
    const to = slotAt(e.clientX);
    const from = order.indexOf(d.id);
    if (to !== from) setOrder(moveItem(order, from, to));
  };
  const onUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    drag.current = null;
    // It glides home from where the finger let go of it.
    const { left, top } = e.currentTarget.getBoundingClientRect();
    if (d.moved) stood.current.set(d.id, { left, top });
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
  const prompt = res ? (
    <PointsLine points={res.points} parts={[`${res.points - res.exact - res.speed} order`, ...(res.perfect ? [`${res.exact} exact`, `${res.speed} speed`] : [])]} multiplier={1} missText="All the wrong way round" />
  ) : phase === "ready" ? (
    "Sound on"
  ) : (
    "Lowest on the left, highest on the right"
  );

  return (
    <div className={s.game} data-nofx data-testid="stairs">
      <GameHud round={index + 1} rounds={ROUNDS} label="Stair" prompt={prompt} score={sumPoints(results)} />

      <div
        className={`${k.stage} ${sound.frame} ${s.board}`}
        data-tone={phase === "result" ? (res?.perfect ? "good" : res && res.points > 0 ? "near" : "bad") : undefined}
        data-testid="stairs-stage"
        data-phase={phase}
        data-answer={r.answer.join(",")}
        data-order={order.join(",")}
        data-result={res ? (res.perfect ? "perfect" : res.points > 0 ? "close" : "miss") : undefined}
      >
        <Sky />
        <div className={`${s.hall} ${sound.wake}`} data-asleep={phase === "ready" || undefined}>
          <div className={s.row} ref={rowRef} style={{ "--n": n } as CSSProperties}>
            {order.map((id, slot) => (
              <span key={`stair${slot}`} className={s.stair} style={{ "--i": slot } as CSSProperties} data-on={lit === id || undefined} aria-hidden>
                {slot === 0 ? "Low" : slot === n - 1 ? "High" : ""}
              </span>
            ))}
            {r.tiles.map((t) => {
              const slot = order.indexOf(t.id);
              const right = checked ? checked.indexOf(t.id) === rank(t.id) : false;
              const state = phase === "reveal" ? (right ? "right" : "wrong") : phase === "result" ? (right ? "right" : "moved") : undefined;
              return (
                <button
                  key={t.id}
                  ref={(el) => {
                    if (el) buttons.current.set(t.id, el);
                    else buttons.current.delete(t.id);
                  }}
                  type="button"
                  className={s.tile}
                  style={{ "--i": slot, ...paint(HUES[t.hue % HUES.length]!) } as CSSProperties}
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
                  <span className={s.card}>
                    {/* The same three bars on every card: what it sounds like is for your ears. */}
                    <svg className={s.wave} viewBox="0 0 44 48" aria-hidden>
                      <rect x={3} y={2} width={9} height={44} rx={4.5} />
                      <rect x={17.5} y={2} width={9} height={44} rx={4.5} />
                      <rect x={32} y={2} width={9} height={44} rx={4.5} />
                    </svg>
                    {r.mixed && <VoiceGlyph voice={t.voice} />}
                    {res && <span className={s.name}>{NAMES[((t.semi % 12) + 12) % 12]}</span>}
                    {res && <span className={s.rank}>{rank(t.id) + 1}</span>}
                  </span>
                </button>
              );
            })}
          </div>
          {res?.perfect && phase === "result" && <Spark tone="great" sparks={22} spread={190} />}
          <div className={s.facts}>
            <span className={k.chip}>
              {n} notes{r.mixed ? ", mixed sounds" : ""}
            </span>
            <span className={k.chip}>{r.minGap <= 1 ? "Very close" : r.minGap <= 2 ? "Close" : r.minGap <= 3 ? "Near" : "Far apart"}</span>
          </div>
        </div>
        {phase === "ready" && <SoundStart title="Tap to hear the notes" note="Tap a card to hear it. Drag the cards so the notes climb from low to high." onClick={start} />}
      </div>

      <div className={s.controls}>
        <button type="button" className={k.quiet} onClick={() => void run(order, r)} disabled={phase === "ready" || phase === "reveal"} data-testid="stairs-play">
          <Glyph name="play" size={20} /> Play row
        </button>
        {phase === "result" ? (
          <button type="button" className={k.next} ref={focusNoScroll} onClick={next} data-testid="stairs-next">
            {index + 1 >= ROUNDS ? "See results" : "Next stair"}
          </button>
        ) : (
          <button type="button" className={k.next} onClick={check} disabled={phase !== "sort"} data-testid="stairs-check">
            Check
          </button>
        )}
      </div>
    </div>
  );
}
