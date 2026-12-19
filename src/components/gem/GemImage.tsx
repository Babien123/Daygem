import type { Gem } from "@/platform/gem-list";
import s from "./GemImage.module.css";

/**
 * A rendered Daygem (pre-rendered from the same shader as the 3D animation, see scripts/gems/render-stills.cjs).
 * `shards` 0-3: how much of it has been forged; the missing parts are dark smoky glass.
 */
export function GemImage({ gem, shards = 3, size = 64, flawless = false, glow = true, alt, className }: { gem: Gem; shards?: number; size?: number; flawless?: boolean; glow?: boolean; alt?: string; className?: string }) {
  const n = Math.max(0, Math.min(3, shards));
  return (
    <span
      className={`${s.wrap} ${className ?? ""}`}
      style={{ width: size, height: size, ["--glow" as string]: gem.glow }}
      data-gem={gem.id}
      data-shards={n}
      data-flawless={flawless || undefined}
      data-glow={(glow && n > 0) || undefined}
      role={alt ? "img" : undefined}
      aria-label={alt}
      aria-hidden={alt ? undefined : true}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- tiny static webp, no optimisation needed */}
      <img
        src={`/gems/${gem.id}-${n}.webp`}
        // Smaller stills for lists and the collection (scripts/gems/resize-stills.py); phones pick by pixel density.
        srcSet={`/gems/${gem.id}-${n}-160.webp 160w, /gems/${gem.id}-${n}-320.webp 320w, /gems/${gem.id}-${n}.webp 640w`}
        sizes={`${size}px`}
        alt=""
        width={size}
        height={size} loading="lazy" decoding="async" draggable={false} />
      {flawless && n === 3 && <span className={s.spark} aria-hidden />}
    </span>
  );
}
