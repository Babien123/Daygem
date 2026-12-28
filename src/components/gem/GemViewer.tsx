"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LEAGUE_HUE, roomLight } from "@/components/console/league-light";
import { Button } from "@/components/ui/Button";
import { useFocusTrap } from "@/components/ui/useFocusTrap";
import { GEMS, type CollectedGem, type Gem } from "@/platform/gems";
import { dateKeyForPuzzle } from "@/platform/theme";
import { GemForge } from "./GemForge";
import { GemImage } from "./GemImage";
import { GemShare } from "./GemShare";
import s from "./GemViewer.module.css";

const day = (p: number) => new Date(`${dateKeyForPuzzle(p)}T12:00:00`).toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short" });
const TOTAL = GEMS.reduce((t, g) => t + g.weight, 0);

/**
 * One kind of Daygem, up close: the live stone to turn with a finger, and the days you collected it.
 * A kind you don't have yet shows as see-through glass with how often it comes up.
 */
export function GemViewer({ gem, mine, onClose, onStep }: { gem: Gem; mine: readonly CollectedGem[]; onClose: () => void; onStep: (dir: 1 | -1) => void }) {
  const panel = useRef<HTMLDivElement>(null);
  const [sharing, setSharing] = useState(false);
  useFocusTrap(panel);
  useEffect(() => {
    if (sharing) return; // the share sheet on top handles the keys
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") onStep(1);
      else if (e.key === "ArrowLeft") onStep(-1);
    };
    window.addEventListener("keydown", onKey);
    panel.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose, onStep, sharing]);

  const have = mine.length > 0;
  const flawless = mine.filter((m) => m.flawless).length;
  const newest = [...mine].reverse();
  const kind = GEMS.findIndex((g) => g.id === gem.id);
  const oneIn = Math.round(TOTAL / gem.weight);

  return createPortal(
    <>
      <div className={`${s.scrim} you`} style={{ ...roomLight(kind), ["--glow" as string]: gem.glow }} onClick={onClose} data-testid="gem-viewer" data-gem={gem.id}>
        <div
          ref={panel}
          className={s.panel}
          data-hue={LEAGUE_HUE[kind]}
          role="dialog"
          aria-modal="true"
          aria-label={have ? `${gem.name}, ${mine.length} collected` : `${gem.name}, not collected yet`}
          tabIndex={-1}
          onClick={(e) => e.stopPropagation()}
        >
          <div className={s.top}>
            <span className={s.eyebrow}>
              {gem.rarity} · about 1 day in {oneIn}
            </span>
            <button type="button" className={s.close} onClick={onClose} aria-label="Close">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <path d="m4 4 10 10M14 4 4 14" />
              </svg>
            </button>
          </div>

          <div className={s.stageRow}>
            <button type="button" className={s.step} onClick={() => onStep(-1)} aria-label="Previous kind">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="m11 4-5 5 5 5" />
              </svg>
            </button>
            <div className={s.stage} data-have={have || undefined} key={gem.id}>
              {have ? <GemForge gem={gem} shards={3} grab lit label={`${gem.name}, turning. Drag to turn it.`} /> : <GemImage gem={gem} shards={0} size={220} className={s.dark} />}
            </div>
            <button type="button" className={s.step} onClick={() => onStep(1)} aria-label="Next kind">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="m7 4 5 5-5 5" />
              </svg>
            </button>
          </div>
          {have && <div className={s.hint}>Drag to turn</div>}

          <h2 className={s.title}>{have ? gem.name : "Undiscovered"}</h2>
          <p className={s.sub} data-flawless={flawless > 0 || undefined}>
            {have ? (
              <>
                <span className="num">×{mine.length}</span> collected
                {flawless > 0 && (
                  <>
                    {" · "}
                    <span className="num">{flawless}</span> flawless
                  </>
                )}
              </>
            ) : (
              <>
                {gem.rarity === "Uncommon" || gem.rarity === "Epic" ? "An" : "A"} {gem.rarity.toLowerCase()} stone you haven&apos;t found yet
              </>
            )}
          </p>

          {have ? (
            <ul className={s.days} aria-label="Days you collected it">
              {newest.slice(0, 5).map((m) => (
                <li key={m.puzzle} data-flawless={m.flawless || undefined}>
                  <GemImage gem={gem} shards={3} size={26} glow={false} />
                  <span>{day(m.puzzle)}</span>
                  <em className="num">No. {m.puzzle}</em>
                  {m.flawless && <b>Flawless</b>}
                </li>
              ))}
              {newest.length > 5 && <li className={s.more}>and {newest.length - 5} more</li>}
            </ul>
          ) : (
            <p className={s.note}>The same stone comes up for everyone on a day. Keep finishing Daily Sets and this one will turn up.</p>
          )}

          <div className={s.actions}>
            {have && newest[0] && (
              <Button variant="accent" size="lg" onClick={() => setSharing(true)} data-testid="gem-share">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />
                </svg>
                Share
              </Button>
            )}
            <Button variant="secondary" size="lg" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      </div>
      {/* Outside the scrim: React events bubble through portals, and a click on the scrim closes the viewer. */}
      {sharing && newest[0] && <GemShare gem={gem} puzzle={newest[0].puzzle} flawless={newest[0].flawless} onClose={() => setSharing(false)} />}
    </>,
    document.body,
  );
}
