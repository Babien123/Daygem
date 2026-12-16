import type { ReactNode } from "react";
import s from "./EmptyState.module.css";

export function EmptyState({
  title,
  body,
  action,
  art,
}: {
  title: string;
  body: ReactNode;
  action?: ReactNode;
  art?: ReactNode;
}) {
  return (
    <div className={s.wrap}>
      {art && <div className={s.art}>{art}</div>}
      <h3 className={s.title}>{title}</h3>
      <p className={s.body}>{body}</p>
      {action && <div className={s.action}>{action}</div>}
    </div>
  );
}
