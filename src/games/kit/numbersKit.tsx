"use client";

import { useEffect, useRef, useState } from "react";
import { sfx } from "@/platform/sfx";
import s from "./numbersKit.module.css";

/*
 * Shared pieces for the numbers sprint games (Factor, Signs, Solve):
 *   useSprint     one clock for the whole game, time-based, ends exactly once
 *   SprintClock   the draining bar with seconds left
 *   SprintEnd     what the board shows when the time is up: "12 cracked, 10 clean"
 *   Burst         sparks flying out of the stage on a good answer
 *   NumberPad     big phone keypad, optional minus key, keyboard support
 */

/** A game-long countdown. `onEnd` is read through a ref, so it always sees the latest state. */
export function useSprint(totalMs: number, onEnd: () => void, running = true) {
  const [left, setLeft] = useState(totalMs);
  const end = useRef(onEnd);
  end.current = onEnd;
  const bonus = useRef(0);
  const startedAt = useRef(0);
  useEffect(() => {
    if (!running) return;
    startedAt.current = performance.now();
    let raf = 0;
    let lastTick = 99;
    const tick = () => {
      const t = Math.max(0, startedAt.current + totalMs + bonus.current - performance.now());
      // Ten steps a second is plenty: the bar glides between them, and the game isn't drawn again every frame.
      setLeft(Math.ceil(t / 100) * 100);
      const secs = Math.ceil(t / 1000);
      if (secs <= 3 && secs >= 1 && secs < lastTick) {
        lastTick = secs;
        sfx.tick(secs === 1);
      }
      if (t <= 0) {
        sfx.timeUp();
        end.current();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [totalMs, running]);
  /** Add (or with a negative number, take away) time. */
  const adjust = (ms: number) => {
    bonus.current += ms;
  };
  return { left, adjust, elapsed: () => Math.max(0, performance.now() - startedAt.current) };
}

export function SprintClock({ left, total, flash }: { left: number; total: number; flash?: { key: number; text: string; good: boolean } | null }) {
  const secs = Math.ceil(left / 1000);
  return (
    <div className={s.clock} data-low={secs <= 8 || undefined} aria-hidden>
      <span className={s.bar} style={{ transform: `translateX(${(Math.max(0, Math.min(1, left / total)) - 1) * 100}%)` }} />
      <span className={`${s.secs} num`}>{secs}s</span>
      {flash && (
        <span key={flash.key} className={s.clockFlash} data-good={flash.good || undefined}>
          {flash.text}
        </span>
      )}
    </div>
  );
}

/** The board when the time is up: how it went, in two or three big numbers. */
export function SprintEnd({ facts }: { facts: readonly (readonly [value: number | string, label: string, tone?: "good" | "bad"])[] }) {
  return (
    <div className={s.end}>
      {facts.map(([value, label, tone], i) => (
        <span key={label} className={s.fact} data-tone={tone} style={{ ["--i" as string]: i }}>
          <b className="num">{value}</b> {label}
        </span>
      ))}
    </div>
  );
}

const SPARKS = 12;
/** Sparks bursting from the middle of its (relative) parent. Change `k` to fire again. */
export function Burst({ k, big = false, color = "#ffc845" }: { k: number; big?: boolean; color?: string }) {
  if (k <= 0) return null;
  return (
    <span key={k} className={s.burst} data-big={big || undefined} aria-hidden>
      <span className={s.ring} style={{ color }} />
      {Array.from({ length: SPARKS }, (_, i) => (
        <span key={i} className={s.spark} style={{ ["--a" as string]: `${(360 / SPARKS) * i + (k % 3) * 9}deg`, ["--d" as string]: `${big ? 110 : 70 + ((i * 37) % 30)}px`, background: color, scale: i % 3 === 0 ? "0.7" : "1" }} />
      ))}
    </span>
  );
}

export type PadKey = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "-" | "back" | "ok";

/**
 * Phone keypad. Digits 1-9, then [back or minus] 0 [ok]. With `minus`, a fifth row holds back and minus.
 * Also listens to the physical keyboard while enabled. `rest` is a short pause between two questions: no presses,
 * but the pad looks the same, so it doesn't blink after every answer.
 */
export function NumberPad({ onKey, disabled: out, rest = false, minus = false, okLabel = "✓" }: { onKey: (k: PadKey) => void; disabled?: boolean; rest?: boolean; minus?: boolean; okLabel?: string }) {
  const disabled = out || rest;
  const cb = useRef(onKey);
  cb.current = onKey;
  useEffect(() => {
    if (disabled) return;
    const onDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[0-9]$/.test(e.key)) cb.current(e.key as PadKey);
      else if (e.key === "Backspace") cb.current("back");
      else if (e.key === "Enter") cb.current("ok");
      else if (minus && (e.key === "-" || e.key === "−")) cb.current("-");
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onDown);
    return () => window.removeEventListener("keydown", onDown);
  }, [disabled, minus]);
  const keys: PadKey[] = ["1", "2", "3", "4", "5", "6", "7", "8", "9", minus ? "-" : "back", "0", "ok"];
  const label = (k: PadKey) => (k === "back" ? "⌫" : k === "ok" ? okLabel : k === "-" ? "±" : k);
  const press = (k: PadKey) => {
    if (disabled) return;
    if (k !== "ok") sfx.tap();
    cb.current(k);
  };
  return (
    <div className={s.pad} data-disabled={out || undefined} data-minus={minus || undefined}>
      {keys.map((k) => (
        <button
          key={k}
          type="button"
          className={s.key}
          data-k={k}
          disabled={disabled}
          onPointerDown={(e) => {
            if (e.pointerType === "mouse" && e.button !== 0) return;
            e.preventDefault();
            press(k);
          }}
          onClick={(e) => {
            // Keyboard activation (Enter/Space on a focused key) arrives as a click with detail 0.
            if (e.detail === 0) press(k);
          }}
          aria-label={k === "back" ? "Delete" : k === "ok" ? "Submit" : k === "-" ? "Minus" : k}
        >
          {label(k)}
        </button>
      ))}
      {minus && (
        <button
          type="button"
          className={`${s.key} ${s.wide}`}
          data-k="back"
          disabled={disabled}
          onPointerDown={(e) => {
            if (e.pointerType === "mouse" && e.button !== 0) return;
            e.preventDefault();
            press("back");
          }}
          onClick={(e) => e.detail === 0 && press("back")}
          aria-label="Delete"
        >
          ⌫
        </button>
      )}
    </div>
  );
}

/** Typed text after a key press. Max length counts digits only. A minus toggles the sign. */
export function typeKey(typed: string, k: PadKey, maxDigits = 4): string {
  if (k === "back") return typed.slice(0, -1);
  if (k === "-") return typed.startsWith("-") ? typed.slice(1) : `-${typed}`;
  if (k === "ok") return typed;
  const digits = typed.replace("-", "");
  if (digits.length >= maxDigits) return typed;
  if (digits === "0") return typed.replace("0", k);
  return typed + k;
}
