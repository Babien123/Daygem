"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { useFocusTrap } from "@/components/ui/useFocusTrap";
import s from "./FirstTimeTips.module.css";

export interface Tip {
  title: string;
  body: string;
  art?: ReactNode;
}

const key = (id: string) => `daygem:tips:${id}`;

/** Whether the short walkthrough should open (first visit to this game). */
export function useFirstTime(id: string): [boolean, (open: boolean) => void] {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      if (!localStorage.getItem(key(id))) setOpen(true);
    } catch {
      /* storage blocked: skip the walkthrough */
    }
  }, [id]);
  const set = (o: boolean) => {
    setOpen(o);
    if (!o)
      try {
        localStorage.setItem(key(id), "1");
      } catch {
        /* ignore */
      }
  };
  return [open, set];
}

/** A three-step walkthrough laid over the board the first time a game is played. */
export function FirstTimeTips({ tips, onClose }: { tips: Tip[]; onClose: () => void }) {
  const [i, setI] = useState(0);
  const tip = tips[i]!;
  const last = i === tips.length - 1;
  const root = useRef<HTMLDivElement>(null);
  useFocusTrap(root);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      // Enter on a focused button (Skip, Next) is that button's own click; don't hijack it.
      const onButton = e.key === "Enter" && (e.target as HTMLElement | null)?.closest?.("button");
      if (e.key === "ArrowRight" || (e.key === "Enter" && !onButton)) {
        e.preventDefault();
        e.stopPropagation();
        last ? onClose() : setI(i + 1);
      }
      if (e.key === "ArrowLeft" && i > 0) setI(i - 1);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });
  return (
    <div ref={root} className={s.scrim} role="dialog" aria-modal="true" aria-label="How it works" data-testid="first-time-tips">
      <div className={s.card} key={i}>
        <span className="eyebrow">
          How it works · {i + 1} / {tips.length}
        </span>
        {tip.art && <div className={s.art}>{tip.art}</div>}
        <h3 className={s.title}>{tip.title}</h3>
        <p className={s.body}>{tip.body}</p>
        <div className={s.dots} aria-hidden>
          {tips.map((_, k) => (
            <span key={k} data-on={k === i || undefined} />
          ))}
        </div>
        <div className={s.actions}>
          <button type="button" className={s.skip} onClick={onClose}>
            Skip
          </button>
          <button type="button" className={s.next} onClick={() => (last ? onClose() : setI(i + 1))} autoFocus>
            {last ? "Let's play" : "Next →"}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Small "How it works" link to open the walkthrough again. */
export function TipsLink({ onOpen }: { onOpen: () => void }) {
  return (
    <button type="button" className={s.link} onClick={onOpen}>
      How it works
    </button>
  );
}
