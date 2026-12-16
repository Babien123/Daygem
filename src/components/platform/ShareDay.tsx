"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { categoryById, categoryColor } from "@/platform/categories";
import { shareLink } from "@/platform/config";
import { setShareText } from "@/platform/share";
import { useStreak } from "@/platform/useSocial";
import type { useDaily } from "@/platform/useDaily";
import { ShareSheet } from "./ShareSheet";

/** "Share today" for the whole Daily Set: text with every game's squares, plus a picture card. */
export function ShareDay({ daily, size = "md" }: { daily: NonNullable<ReturnType<typeof useDaily>>; size?: "sm" | "md" }) {
  const [open, setOpen] = useState(false);
  const streak = useStreak();
  if (daily.completed === 0) return null;
  const theme = daily.theme ? categoryById(daily.theme).label : null;
  const lines = daily.slots.map((sl) => ({ title: sl.game?.title ?? "–", rounds: sl.result?.rounds ?? null, score: sl.result?.score ?? null }));
  const link = shareLink("/daily");
  const text = setShareText({ puzzle: daily.puzzle, lines, streak: streak?.current ?? 0, theme, link });
  const card = {
    eyebrow: `No. ${daily.puzzle} · ${new Date(`${daily.dateKey}T12:00:00`).toLocaleDateString("en-US", { day: "numeric", month: "short" })}`,
    title: daily.completed === daily.slots.length ? "Daily Set done" : "Daily Set",
    badge: theme ? `${theme} day` : `${daily.completed}/${daily.slots.length} played`,
    rows: daily.slots.map((sl) => ({ title: sl.game?.title ?? "–", color: sl.game ? categoryColor(sl.game.category) : "#555", rounds: sl.result?.rounds ?? null, score: sl.result?.score ?? null })),
    total: daily.total,
    streak: streak?.current ?? 0,
    link,
    hook: "Can you beat my day?",
  };
  return (
    <>
      <Button variant="secondary" size={size} onClick={() => setOpen(true)} data-testid="share-day">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />
        </svg>
        Share today
      </Button>
      {open && <ShareSheet text={text} card={card} fileName={`daygem-${daily.puzzle}`} onClose={() => setOpen(false)} />}
    </>
  );
}
