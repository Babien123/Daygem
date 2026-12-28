"use client";

import s from "./words-Keyboard.module.css";

const ROWS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];

export type KeyState = "right" | "near" | "out" | "hint";

/**
 * On-screen QWERTY keyboard for the Words games (Ladder, Crack). Fires on pointerdown so fast typing never
 * loses a tap, and keeps the buttons focusable for keyboard and screen-reader users (click still works).
 */
export function WordsKeyboard({
  onLetter,
  onEnter,
  onBack,
  states,
  disabled,
  enterLabel = "Enter",
  ready,
}: {
  onLetter: (ch: string) => void;
  onEnter?: () => void;
  onBack?: () => void;
  states?: Partial<Record<string, KeyState>>;
  disabled?: boolean;
  enterLabel?: string;
  /** Something is typed that can be sent: the Enter key turns gold. */
  ready?: boolean;
}) {
  const press = (fn: () => void) => ({
    onPointerDown: (e: React.PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.preventDefault();
      fn();
    },
    onClick: (e: React.MouseEvent) => {
      // Keyboard activation (Enter/Space on a focused key) arrives as a click with detail 0.
      if (e.detail === 0) fn();
    },
  });
  return (
    <div className={s.kb} data-testid="keyboard" data-disabled={disabled || undefined}>
      {ROWS.map((row, r) => (
        <div key={row} className={s.row}>
          {r === 2 && onEnter && (
            <button type="button" className={`${s.key} ${s.wide}`} data-ready={ready || undefined} disabled={disabled} {...press(onEnter)}>
              {enterLabel}
            </button>
          )}
          {[...row].map((ch) => (
            <button key={ch} type="button" className={s.key} data-state={states?.[ch]} disabled={disabled} data-key={ch} {...press(() => onLetter(ch))}>
              {ch}
            </button>
          ))}
          {r === 2 && onBack && (
            <button type="button" className={`${s.key} ${s.wide}`} disabled={disabled} aria-label="Delete" {...press(onBack)}>
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
                <path d="M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                <path d="M12 9l6 6M18 9l-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
