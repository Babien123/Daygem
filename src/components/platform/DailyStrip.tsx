import type { DailySlotView } from "@/platform/useDaily";
import s from "./DailyStrip.module.css";

/** The signature element: one segment per daily challenge, filled when played. */
export function DailyStrip({ slots, size = "md" }: { slots: readonly DailySlotView[]; size?: "sm" | "md" }) {
  return (
    <div className={`${s.strip} ${s[size]}`} role="list" aria-label="Daily Set progress">
      {slots.map((slot) => {
        const pct = slot.result ? 100 : 0; // a finished challenge fills its segment
        return (
          <div
            key={slot.index}
            role="listitem"
            className={s.seg}
            data-state={slot.state}
            aria-label={`Challenge ${slot.index + 1}: ${slot.state === "done" ? `${slot.result?.score} points` : slot.state === "open" ? "not played" : "coming soon"}`}
          >
            <span className={s.fill} style={{ width: `${pct}%` }} />
          </div>
        );
      })}
    </div>
  );
}
