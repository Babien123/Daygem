"use client";

import { useMemo } from "react";
import { ShareSheet } from "@/components/platform/ShareSheet";
import { shareLink } from "@/platform/config";
import { gemCardBlob, gemShareText } from "@/platform/gem-card-image";
import { gemCollection, type Gem } from "@/platform/gems";
import { usePlayer, useResults } from "@/platform/hooks";
import { dateKeyForPuzzle } from "@/platform/theme";

const dateLabel = (p: number) =>
  new Date(`${dateKeyForPuzzle(p)}T12:00:00`).toLocaleDateString("en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

/** Share one collected Daygem as a picture (plus a short text), from the day it was collected. */
export function GemShare({ gem, puzzle, flawless, onClose }: { gem: Gem; puzzle: number; flawless: boolean; onClose: () => void }) {
  const results = useResults();
  const player = usePlayer();
  const c = useMemo(() => gemCollection(results), [results]);
  const count = Math.max(1, c.counts.find((x) => x.gem.id === gem.id)?.count ?? 0);
  const kinds = Math.max(1, c.kinds);
  const link = shareLink("/");
  const data = {
    gem,
    puzzle,
    flawless,
    count,
    kinds,
    name: player.name,
    link,
    dateLabel: dateLabel(puzzle),
  };
  return (
    <ShareSheet
      text={gemShareText(data)}
      draw={() => gemCardBlob(data)}
      fileName={`daygem-${gem.id}-${puzzle}`}
      heading={`Share your ${gem.name}`}
      alt={`Your ${gem.name}, collected ${data.dateLabel}`}
      hint="The picture shows the stone, the day you found it and your name. No answers."
      lit
      onClose={onClose}
    />
  );
}
