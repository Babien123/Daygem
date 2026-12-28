"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LEAGUE_HUE, roomLight } from "@/components/console/league-light";
import { Button } from "@/components/ui/Button";
import btn from "@/components/ui/Button.module.css";
import { useFocusTrap } from "@/components/ui/useFocusTrap";
import { GEMS } from "@/platform/gem-list";
import type { Gem } from "@/platform/gems";
import { markSeenOnce } from "@/platform/seen";
import { GemForge } from "./GemForge";
import { GemShare } from "./GemShare";
import s from "./GemMoment.module.css";

/**
 * The day's gem coming together, given the whole screen on a phone: the third shard arrives, the three
 * drift apart, charge and fuse into one stone. A tap skips to the finished gem (silently); Continue
 * closes it. Plays once per day: opening it marks the day's gem as put together.
 */
export function GemMoment({ gem, puzzle, flawless, onClose }: { gem: Gem; puzzle: number; flawless: boolean; onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  const kind = GEMS.findIndex((g) => g.id === gem.id);
  const [done, setDone] = useState(false);
  const [skip, setSkip] = useState(false);
  const [sharing, setSharing] = useState(false);
  useFocusTrap(panel);
  useEffect(() => {
    if (sharing) return; // the share sheet on top handles the keys
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, sharing]);
  useEffect(() => markSeenOnce(puzzle, "fused", 3), [puzzle]);
  // The words never wait on the 3D (slow devices, no WebGL).
  useEffect(() => {
    const id = window.setTimeout(() => setDone(true), 5200);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <div className={`${s.scrim} you`} style={{ ...roomLight(kind), ["--glow" as string]: gem.glow }} data-done={done || undefined} data-testid="gem-moment">
      <div
        ref={panel}
        className={s.panel}
        data-hue={LEAGUE_HUE[kind]}
        role="dialog"
        aria-modal="true"
        aria-label={`${gem.name} collected`}
        onPointerDown={(e) => {
          if (!(e.target as HTMLElement).closest("a,button")) {
            setSkip(true);
            setDone(true);
          }
        }}
      >
        <div className={s.eyebrow}>Daily Set No. {puzzle}</div>
        <div className={s.stage}>
          <GemForge gem={gem} shards={3} animate="fuse" skip={skip} lit label={`${gem.name}: three shards fusing into one stone`} onDone={() => setDone(true)} delayMs={250} />
        </div>
        <div className={s.words} aria-live="polite">
          <h2 className={s.title}>{gem.name} collected</h2>
          <p className={s.sub} data-flawless={flawless || undefined}>
            <span className="num">No. {puzzle}</span>
            <span aria-hidden> · </span>
            {flawless ? "Flawless" : gem.rarity}
          </p>
        </div>
        <div className={s.actions}>
          <Button variant="accent" size="lg" onClick={onClose} className={s.go} data-testid="gem-continue">
            Continue
          </Button>
          <div className={s.row}>
            <Button variant="secondary" size="lg" onClick={() => setSharing(true)} data-testid="gem-moment-share">
              Share gem
            </Button>
            <Link href="/profile#gems" className={`${btn.btn} ${btn.ghost} ${btn.lg}`} onClick={onClose}>
              View collection
            </Link>
          </div>
        </div>
      </div>
      {sharing && <GemShare gem={gem} puzzle={puzzle} flawless={flawless} onClose={() => setSharing(false)} />}
    </div>
  );
}
