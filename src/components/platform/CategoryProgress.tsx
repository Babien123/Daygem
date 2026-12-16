"use client";

import { useHydrated, useResults } from "@/platform/hooks";
import s from "./CategoryProgress.module.css";

/** "3 of 5 played · 12 plays" with a small progress bar, for a category page. */
export function CategoryProgress({ ids }: { ids: readonly string[] }) {
  const hydrated = useHydrated();
  const results = useResults();
  if (!hydrated) return null;
  const mine = results.filter((r) => ids.includes(r.gameId));
  const played = new Set(mine.map((r) => r.gameId)).size;
  return (
    <div className={s.wrap} data-testid="category-progress">
      <span>
        <b className="num">{played}</b> of {ids.length} played
        {mine.length > 0 && <span className={s.dim}> · {mine.length} plays</span>}
      </span>
      <span className={s.track} aria-hidden>
        <span className={s.fill} style={{ width: `${(played / ids.length) * 100}%` }} />
      </span>
    </div>
  );
}
