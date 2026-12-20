import Link from "next/link";
import { GemImage } from "@/components/gem/GemImage";
import type { WeekGemDay } from "@/platform/gems";
import s from "./WeekGems.module.css";

/**
 * This week's seven gems in a row, Monday first: the ones you have are lit, a missed day is an empty
 * setting, today's fills as you play and the days to come wait as dark glass.
 * `inline` drops the link and the frame, for use inside a card that is already a link.
 */
export function WeekGems({ days, inline = false, size = 26 }: { days: readonly WeekGemDay[]; inline?: boolean; size?: number }) {
  const got = days.filter((d) => d.state === "collected").length;
  const label = `This week: ${got} of 7 gems collected`;
  const row = (
    <span className={s.row} aria-hidden>
      {days.map((d, i) => (
        <span key={i} className={s.day} data-state={d.state} style={{ ["--glow" as string]: d.gem?.glow ?? "transparent" }}>
          <em>{d.letter}</em>
          <span className={s.stone} style={{ width: size, height: size }}>
            {d.gem && d.state !== "missed" && d.state !== "none" ? <GemImage gem={d.gem} shards={d.shards} size={size} flawless={d.flawless} glow={false} /> : <i />}
          </span>
        </span>
      ))}
    </span>
  );
  if (inline) {
    return (
      <span className={s.week} data-inline role="img" aria-label={label} data-testid="week-gems">
        {row}
      </span>
    );
  }
  return (
    <Link href="/profile#gems" className={s.week} aria-label={`${label}. See your collection`} data-testid="week-gems">
      <span className={s.lab}>
        This week
        <b className="num">
          {got}
          <span>/7</span>
        </b>
      </span>
      {row}
    </Link>
  );
}
