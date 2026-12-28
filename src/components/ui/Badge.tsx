import type { ReactNode } from "react";
import s from "./Badge.module.css";

export function Badge({
  tone = "neutral",
  children,
  dot,
}: {
  tone?: "neutral" | "accent" | "success" | "muted";
  children: ReactNode;
  /** Show a small live dot before the label. */
  dot?: boolean;
}) {
  return (
    <span className={`${s.badge} ${s[tone]}`} data-tone={tone}>
      {dot && <span className={s.dot} aria-hidden />}
      {children}
    </span>
  );
}
