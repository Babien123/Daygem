import type { ReactNode } from "react";
import s from "./Tools.module.css";

const ICONS = {
  undo: <path d="M9 14.5 4 9.5l5-5M4.5 9.5H14a5.5 5.5 0 0 1 0 11h-3" />,
  reset: <path d="M4 12.5a8 8 0 1 0 2.4-6.2M4 3.5v5.2h5.2" />,
  hint: <path d="M9.2 17.6h5.6M10.2 21h3.6M12 2.8a6.2 6.2 0 0 0-3.9 11c.8.7 1.1 1.4 1.1 2.2h5.6c0-.8.3-1.5 1.1-2.2a6.2 6.2 0 0 0-3.9-11Z" />,
  flag: <path d="M6 21.5V3.5M6 4.8c4-2.6 7.4 2 12.5 0v8.4c-5.1 2-8.5-2.6-12.5 0" />,
  clear: <path d="M8 20.2 3.7 16a2 2 0 0 1 0-2.8l8.9-8.9a2 2 0 0 1 2.8 0l4.4 4.4a2 2 0 0 1 0 2.8l-8.7 8.7H8Zm0 0h12M8.6 8.4l7 7" />,
  skip: <path d="m5 5 8.5 7L5 19V5ZM18.5 5v14" />,
  fill: <path d="M6.5 4h11A2.5 2.5 0 0 1 20 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5v-11A2.5 2.5 0 0 1 6.5 4Z" fill="#fff" />,
  cross: <path d="m6 6 12 12M18 6 6 18" strokeWidth="3.2" />,
  notes: <path d="m4 20 1.1-4.6L16.6 3.9a2.2 2.2 0 0 1 3.1 0l.4.4a2.2 2.2 0 0 1 0 3.1L8.6 18.9 4 20Zm10.4-13.9 3.5 3.5" />,
} as const;
export type ToolIcon = keyof typeof ICONS;

/** The row of tools under a puzzle: Undo, Reset, Hint, Give up. They share the width, each with a picture of what it does. */
export function Tools({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={`${s.tools} ${className ?? ""}`} data-tools>
      {children}
    </div>
  );
}

/** One of them. `cost` is what it takes from the score, `on` marks a tool that is switched on (Notes). */
export function Tool({ icon, onClick, disabled, cost, on, children, testId }: { icon: ToolIcon; onClick: () => void; disabled?: boolean; cost?: number; on?: boolean; children: ReactNode; testId?: string }) {
  return (
    <button type="button" className={s.tool} onClick={onClick} disabled={disabled} aria-pressed={on} data-testid={testId}>
      <svg viewBox="0 0 24 24" aria-hidden>
        {ICONS[icon]}
      </svg>
      <span className={s.name}>{children}</span>
      {cost !== undefined && <span className={s.cost}>−{cost}</span>}
    </button>
  );
}
