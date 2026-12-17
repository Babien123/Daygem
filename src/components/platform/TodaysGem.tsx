"use client";

import Link from "next/link";
import { useMemo } from "react";
import { GemImage } from "@/components/gem/GemImage";
import { todaysGem } from "@/platform/gems";
import { useResults } from "@/platform/hooks";
import { useDaily } from "@/platform/useDaily";
import s from "./TodaysGem.module.css";

/** "Gem of the day": what you collect by finishing all of today's Daily Set. */
export function TodaysGem() {
  const daily = useDaily();
  const results = useResults();
  const puzzle = daily?.puzzle;
  const info = useMemo(() => (puzzle ? todaysGem(results, puzzle) : null), [results, puzzle]);
  if (!daily || !info) return null;
  const { gem, collected } = info;
  const left = daily.playableCount - daily.completed;
  return (
    <Link
      href="/profile#gems"
      className={s.strip}
      style={{ ["--glow" as string]: gem.glow }}
      data-collected={collected ? true : undefined}
      data-testid="todays-gem"
      data-gem={gem.id}
    >
      <span className={s.icon}>
        <GemImage gem={gem} shards={collected ? 3 : Math.min(3, daily.completed)} size={52} flawless={!!collected?.flawless} />
      </span>
      <span className={s.text}>
        <span className={s.eyebrow}>
          Today's Daygem · <span className={s.rarity}>{gem.rarity}</span>
        </span>
        {collected ? (
          <span>
            <b>{gem.name} collected{collected.flawless ? ", flawless" : ""}.</b>{" "}
            {collected.flawless ? "You beat your usual in every game." : "Beat your usual in all three for a flawless one."}
          </span>
        ) : (
          <span>
            Finish {left === daily.playableCount ? "all three" : left === 1 ? "the last game" : `the last ${left}`} to collect today&apos;s <b>{gem.name}</b>.
          </span>
        )}
      </span>
    </Link>
  );
}
