"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { EstimationVerdict } from "./EstimationVerdict";
import type { Tier } from "./estimationScore";
import { focusNoScroll } from "./GameHud";
import ui from "./EstimationUi.module.css";
import k from "./Stage.module.css";

export type Tone = "good" | "near" | "bad";

/** The frame colour for games that judge in words of their own instead of tiers. */
export const tierOf = (tone: Tone | "perfect"): Tier => (tone === "good" ? "great" : tone === "near" ? "off" : tone === "bad" ? "miss" : "perfect");

/** A round minus or plus. Hold it and it keeps going. */
export function Step({ dir, label, onStep, disabled, testId }: { dir: -1 | 1; label: string; onStep: () => void; disabled?: boolean; testId?: string }) {
  const latest = useRef(onStep);
  latest.current = onStep;
  const timer = useRef(0);
  const repeated = useRef(false);
  const release = () => window.clearTimeout(timer.current);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (disabled) window.clearTimeout(timer.current);
  }, [disabled]);
  return (
    <button
      type="button"
      className={k.step}
      aria-label={label}
      disabled={disabled}
      data-testid={testId}
      onPointerDown={() => {
        repeated.current = false;
        const again = () => {
          repeated.current = true;
          latest.current();
          timer.current = window.setTimeout(again, 55);
        };
        timer.current = window.setTimeout(again, 420);
      }}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => {
        // The click that ends a long press is not one more step.
        if (repeated.current) repeated.current = false;
        else latest.current();
      }}
    >
      {dir < 0 ? "−" : "+"}
    </button>
  );
}

/** A number you set: the number between its − and +, and a slider under it. `at` is where the slider stands, min to max. */
export function Setter({
  value, unit, at, min, max, step = 1, onAt, onStep, label, less, more, marks, idle, disabled, testId, sliderTestId,
}: {
  value: ReactNode;
  unit?: string;
  at: number;
  min: number;
  max: number;
  step?: number;
  onAt: (at: number) => void;
  onStep: (dir: -1 | 1) => void;
  /** what the slider, the minus and the plus are called */
  label: string;
  less: string;
  more: string;
  /** numbers under the slider, at = 0..1 along it */
  marks?: readonly { at: number; text: string }[];
  /** nothing chosen yet: the number is faint */
  idle?: boolean;
  disabled?: boolean;
  testId?: string;
  sliderTestId?: string;
}) {
  return (
    <div className={ui.setter}>
      <div className={ui.row}>
        <Step dir={-1} label={less} onStep={() => onStep(-1)} disabled={disabled} />
        <span className={`${k.read} ${ui.value} num`} data-idle={idle || undefined} data-testid={testId}>
          {value}
          {unit && <small>{unit}</small>}
        </span>
        <Step dir={1} label={more} onStep={() => onStep(1)} disabled={disabled} />
      </div>
      <div>
        <input
          type="range"
          className={k.range}
          min={min}
          max={max}
          step={step}
          value={at}
          disabled={disabled}
          onChange={(e) => onAt(Number(e.target.value))}
          style={{ ["--v" as string]: (at - min) / (max - min) }}
          aria-label={label}
          data-testid={sliderTestId}
        />
        {marks && (
          <div className={ui.marks} aria-hidden>
            {marks.map((m) => (
              <span key={m.text} style={{ left: `${m.at * 100}%` }}>
                {m.text}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** Two tiles side by side when the answer is shown: what you said, in the colour of how close it was, and what it was. */
export function Compare({ tone, you, truth, unit, youLabel = "You said", truthLabel = "It was" }: { tone: Tone; you: ReactNode; truth: ReactNode; unit?: string; youLabel?: string; truthLabel?: string }) {
  return (
    <div className={ui.compare}>
      <div data-tone={tone}>
        {youLabel}
        <b>
          {you}
          {unit && <small>{unit}</small>}
        </b>
      </div>
      <div>
        {truthLabel}
        <b>
          {truth}
          {unit && <small>{unit}</small>}
        </b>
      </div>
    </div>
  );
}

/**
 * What stands beside the board (under it on a phone): the goal, on computers where there is room for it, then a line of
 * help or a button, and when the answer is shown how close it was and the way on. It keeps its height, so nothing jumps.
 */
export function Aside({ goal, hint, action, result, next }: {
  goal?: ReactNode;
  hint?: ReactNode;
  /** a button to press instead of the hint, such as Lock in */
  action?: ReactNode;
  result?: { tier: Tier; detail: string } | null;
  next?: { text: string; onClick: () => void; testId?: string } | null;
}) {
  return (
    <div className={ui.side}>
      {goal && <div className={ui.goal}>{goal}</div>}
      <div className={ui.after}>
        {result && <EstimationVerdict tier={result.tier} detail={result.detail} />}
        {next && (
          <button type="button" className={k.next} onClick={next.onClick} ref={focusNoScroll} data-testid={next.testId}>
            {next.text} →
          </button>
        )}
        {!result && !next && (
          <>
            {action}
            {hint && <p className={ui.hint}>{hint}</p>}
          </>
        )}
      </div>
    </div>
  );
}
