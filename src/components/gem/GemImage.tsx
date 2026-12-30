import type { Gem } from "@/platform/gem-list";
import s from "./GemImage.module.css";

/**
 * A Daygem, painted bright so it shows on coloured pages (scripts/gems/lit-stills.mjs). `shards` 0-3: how much of it
 * has been forged; the missing parts are see-through glass. `rendered` gives the raw still instead (render-stills.cjs),
 * dark and exactly like the 3D stone, for where that one takes over or falls back.
 */
export function GemImage({ gem, shards = 3, size = 64, flawless = false, glow = true, alt, className, rendered = false }: { gem: Gem; shards?: number; size?: number; flawless?: boolean; glow?: boolean; alt?: string; className?: string; rendered?: boolean }) {
  const n = Math.max(0, Math.min(3, shards));
  const src = rendered ? `/gems/${gem.id}-${n}` : `/gems/${gem.id}-lit${n === 3 ? "" : `-${n}`}`;
  return (
    <span
      className={`${s.wrap} ${className ?? ""}`}
      style={{ width: size, height: size, ["--glow" as string]: gem.glow }}
      data-gem={gem.id}
      data-shards={n}
      data-rendered={rendered || undefined}
      data-flawless={flawless || undefined}
      data-glow={(glow && n > 0) || undefined}
      role={alt ? "img" : undefined}
      aria-label={alt}
      aria-hidden={alt ? undefined : true}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- tiny static webp, no optimisation needed */}
      <img
        src={rendered ? `${src}.webp` : `${src}-256.webp`}
        // Phones pick by pixel density.
        srcSet={rendered ? `${src}-160.webp 160w, ${src}-320.webp 320w, ${src}.webp 640w` : `${src}-96.webp 96w, ${src}-256.webp 256w${n === 3 ? `, ${src}.webp 512w` : ""}`}
        sizes={`${size}px`}
        alt=""
        width={size}
        height={size} loading="lazy" decoding="async" draggable={false} />
      {flawless && n === 3 && <span className={s.spark} data-keep aria-hidden />}
    </span>
  );
}
