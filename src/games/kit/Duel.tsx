"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { sfx } from "@/platform/sfx";
import type { DuelResult } from "./duel";
import s from "./Duel.module.css";

/** You vs computer header: names, counts, a tug-of-war bar and whose turn it is. */
export function DuelTally({
  you,
  ai,
  turn,
  youMark,
  aiMark,
  youLabel = "You",
  aiLabel = "Computer",
  bar = true,
}: {
  you: ReactNode;
  ai: ReactNode;
  turn: "you" | "ai" | "over";
  youMark?: ReactNode;
  aiMark?: ReactNode;
  youLabel?: string;
  aiLabel?: string;
  /** Share for the bar, 0..1, or false to hide it. */
  bar?: number | boolean;
}) {
  const share = typeof bar === "number" ? bar : 0.5;
  return (
    <div className={s.tally} data-long={(bar !== false && youLabel.length + aiLabel.length > 13) || undefined}>
      <span className={s.side} data-active={turn === "you" || undefined}>
        {youMark}
        {youLabel} <b className="num" data-testid="you-count">{you}</b>
      </span>
      {bar !== false ? (
        <span className={s.bar} aria-hidden>
          <span className={s.barYou} style={{ width: `${Math.max(0, Math.min(1, share)) * 100}%` }} />
        </span>
      ) : (
        <span />
      )}
      <span className={`${s.side} ${s.sideRight}`} data-active={turn === "ai" || undefined}>
        <b className="num" data-testid="ai-count">{ai}</b> {aiLabel}
        {aiMark}
      </span>
    </div>
  );
}

export function DuelPrompt({ over, result, text, turn }: { over: boolean; result?: DuelResult; text?: string; turn: "you" | "ai" }) {
  if (over && result) return <span className={s[`res_${result}`]}>{text ?? (result === "win" ? "You win" : result === "draw" ? "Draw" : "Computer wins")}</span>;
  if (turn === "ai") return <span className={s.thinking}>Computer is thinking</span>;
  return <>{text ?? "Your move"}</>;
}

/** Fanfare, shrug or low note once the game is decided. */
export function useDuelEndSound(result: DuelResult | null | undefined) {
  useEffect(() => {
    if (!result) return;
    const id = window.setTimeout(() => (result === "win" ? sfx.solved() : result === "draw" ? sfx.near() : sfx.wrong()), 450);
    return () => window.clearTimeout(id);
  }, [result]);
}

/** Runs the computer's move after a short think, when it is its turn. `move` is read through a ref. */
export function useAiTurn(active: boolean, move: () => void, delay = 650, key: unknown = null) {
  const ref = useRef(move);
  ref.current = move;
  useEffect(() => {
    if (!active) return;
    const id = window.setTimeout(() => ref.current(), delay);
    return () => window.clearTimeout(id);
  }, [active, delay, key]);
}

/** Bottom row: a hint while playing; the score line and "See results" when the game is over. */
export function DuelFooter({ over, hint, summary, onFinish, extra }: { over: boolean; hint: ReactNode; summary?: ReactNode; onFinish: () => void; extra?: ReactNode }) {
  useEffect(() => {
    if (!over) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !(e.target as HTMLElement | null)?.closest?.("button")) onFinish();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [over, onFinish]);
  return (
    <div className={s.footer}>
      {over ? (
        <>
          <span className={s.hint}>{summary}</span>
          <span className={s.endBtns}>
            {extra}
            <button type="button" className={s.next} onClick={onFinish} autoFocus>
              See results →
            </button>
          </span>
        </>
      ) : (
        <span className={s.hint}>{hint}</span>
      )}
    </div>
  );
}

/** A short message laid over the board ("Extra turn", "No move: pass"). */
export function DuelToast({ note }: { note: { n: number; text: string } | null }) {
  if (!note) return null;
  return (
    <span key={note.n} className={s.toast} role="status">
      {note.text}
    </span>
  );
}

/** Big win/loss banner that sweeps over the board when the game ends. */
export function DuelBanner({ result, title, sub }: { result: DuelResult | null | undefined; title?: string; sub?: string }) {
  if (!result) return null;
  return (
    <div className={s.banner} data-result={result} aria-hidden>
      <span className={s.bannerTitle}>{title ?? (result === "win" ? "Victory" : result === "draw" ? "Draw" : "Defeat")}</span>
      {sub && <span className={s.bannerSub}>{sub}</span>}
    </div>
  );
}

export { s as duelStyles };
