"use client";

import { useEffect } from "react";
import { sfx } from "@/platform/sfx";
import { type Tier, TIER_LABEL } from "./estimationScore";
import s from "./EstimationVerdict.module.css";

const RAYS = 12;

/**
 * How close it was: the tier word ("Bullseye", "Great", "Close"...) and the error ("2% short"), on a tile in its
 * colour. Bullseyes and greats throw sparks. It stands beside the board (<Aside> puts it there), never over the answer.
 */
export function EstimationVerdict({ tier, detail }: { tier: Tier; detail: string; place?: string }) {
  useEffect(() => {
    if (tier === "perfect") sfx.sparkle();
  }, [tier]);
  return (
    <div className={s.wrap} data-tier={tier} data-testid="estimation-verdict">
      {(tier === "perfect" || tier === "great") && (
        <span className={s.burst} aria-hidden>
          {Array.from({ length: RAYS }, (_, i) => (
            <span key={i} style={{ ["--r" as string]: `${(360 / RAYS) * i + (i % 2) * 8}deg`, ["--d" as string]: `${[64, 48, 56][i % 3]}px` }} />
          ))}
        </span>
      )}
      <span className={s.tier}>{TIER_LABEL[tier]}</span>
      <span className={s.detail}>{detail}</span>
    </div>
  );
}
