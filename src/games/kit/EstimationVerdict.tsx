"use client";

import { useEffect } from "react";
import { sfx } from "@/platform/sfx";
import { type Tier, TIER_LABEL } from "./estimationScore";
import s from "./EstimationVerdict.module.css";

const RAYS = 12;

/**
 * The reveal badge for the estimation games: tier word ("Bullseye", "Great", "Close"...) and the
 * error ("2% off"), popping in over the stage. Bullseyes and greats burst with sparks; a bullseye
 * also sparkles. Place inside a `position: relative` stage.
 */
export function EstimationVerdict({ tier, detail, place = "top" }: { tier: Tier; detail: string; place?: "top" | "center" | "bottom" }) {
  useEffect(() => {
    if (tier === "perfect") sfx.sparkle();
  }, [tier]);
  const burst = tier === "perfect" || tier === "great";
  return (
    <div className={s.wrap} data-place={place} data-tier={tier} data-testid="estimation-verdict">
      {burst && (
        <span className={s.burst} aria-hidden>
          {Array.from({ length: RAYS }, (_, k) => (
            <span key={k} style={{ ["--a" as string]: `${(360 / RAYS) * k + (k % 2) * 8}deg`, ["--d" as string]: `${k % 3 === 0 ? 64 : k % 3 === 1 ? 48 : 56}px` }} />
          ))}
        </span>
      )}
      <span className={s.pill}>
        <span className={s.tier}>{TIER_LABEL[tier]}</span>
        <span className={s.detail}>{detail}</span>
      </span>
    </div>
  );
}
