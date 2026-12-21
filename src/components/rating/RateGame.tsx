"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { REASONS, STAR_WORDS, asksWhy, ratingPrompt, ratingsStore, withRating, withReasonToggled, type Reason, type Stars } from "@/platform/ratings";
import { syncRating } from "@/platform/server-sync";
import { sfx } from "@/platform/sfx";
import s from "./RateGame.module.css";

const STARS: Stars[] = [1, 2, 3, 4, 5];

/**
 * "What did you think of Outline?" with five stars, on the results screen. Asked the first time (and
 * again after many more plays); after that it shows the player's own stars, small, so they can change them.
 */
export function RateGame({ gameId, title, plays }: { gameId: string; title: string; plays: number }) {
  const ratings = useSyncExternalStore(ratingsStore.subscribe, ratingsStore.get, ratingsStore.getServerSnapshot);
  const existing = ratings[gameId];
  // Decided when the screen opens, so the card doesn't shrink the moment a star is tapped.
  const [mode] = useState(() => ratingPrompt(ratingsStore.get()[gameId], plays));
  const [justRated, setJustRated] = useState(false);
  const [hover, setHover] = useState<Stars | null>(null);
  const current = existing?.stars ?? null;
  const shown = hover ?? (mode === "ask-again" && !justRated ? null : current);

  function rate(stars: Stars) {
    const next = withRating(ratingsStore.get(), gameId, stars, plays);
    ratingsStore.set(next);
    syncRating(gameId, stars, plays, next[gameId]?.reasons);
    setJustRated(true);
    sfx.select(stars - 1);
  }

  // "What was wrong?" picks: saved here at once, sent to the server once the player stops tapping.
  const sendTimer = useRef(0);
  const sendLater = () => {
    window.clearTimeout(sendTimer.current);
    sendTimer.current = window.setTimeout(() => {
      sendTimer.current = 0;
      const r = ratingsStore.get()[gameId];
      if (r) syncRating(gameId, r.stars, r.plays, r.reasons);
    }, 700);
  };
  useEffect(
    () => () => {
      // Leaving the screen: send what's pending right away.
      if (!sendTimer.current) return;
      window.clearTimeout(sendTimer.current);
      const r = ratingsStore.get()[gameId];
      if (r) syncRating(gameId, r.stars, r.plays, r.reasons);
    },
    [gameId],
  );
  function toggle(reason: Reason) {
    ratingsStore.set(withReasonToggled(ratingsStore.get(), gameId, reason));
    sfx.tap();
    sendLater();
  }
  // Asked right after a low rating given on this screen (not for an old low rating shown small).
  const why = justRated && current !== null && asksWhy(current);
  const picked = existing?.reasons ?? [];

  const compact = mode === "rated";
  const question = mode === "ask-again" ? `Still feel the same about ${title}?` : `What did you think of ${title}?`;
  const line = justRated && current ? `Thanks! You gave it ${current} of 5.` : compact ? "Your rating" : hover ? STAR_WORDS[hover] : "Tap a star to rate this game";

  return (
    <section className={s.rate} data-compact={compact || undefined} data-rated={justRated || undefined} aria-label={`Rate ${title}`} data-testid="rate-game">
      <div className={s.text}>
        {!compact && <b className={s.q}>{question}</b>}
        <span className={s.line} aria-live="polite" data-testid="rate-line">
          {line}
        </span>
      </div>
      <div className={s.stars} role="radiogroup" aria-label={`Your rating for ${title}`} onPointerLeave={() => setHover(null)}>
        {STARS.map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={current === n}
            aria-label={`${n} star${n > 1 ? "s" : ""}: ${STAR_WORDS[n]}`}
            className={s.star}
            data-on={(shown !== null && n <= shown) || undefined}
            data-testid={`rate-${n}`}
            onPointerEnter={(e) => e.pointerType === "mouse" && setHover(n)}
            onFocus={() => setHover(null)}
            onClick={() => rate(n)}
          >
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M12 2.6l2.8 6 6.5.7-4.9 4.4 1.4 6.4L12 16.8 6.2 20.1l1.4-6.4L2.7 9.3l6.5-.7z" />
            </svg>
          </button>
        ))}
      </div>
      {why && (
        <div className={s.why} role="group" aria-label="What was wrong?" data-testid="rate-why">
          <b>What was wrong?</b>
          <div className={s.reasons}>
            {REASONS.map((r) => (
              <button key={r.id} type="button" className={s.reason} aria-pressed={picked.includes(r.id)} onClick={() => toggle(r.id)} data-testid={`why-${r.id}`}>
                {r.label}
              </button>
            ))}
          </div>
          {picked.length > 0 && <small className={s.whyThanks}>Thanks, that helps us fix it.</small>}
        </div>
      )}
    </section>
  );
}
