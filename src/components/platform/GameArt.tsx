import { CategoryGlyph } from "@/components/ui/CategoryGlyph";
import { createRng } from "@/platform/rng";
import { Suspense, type ComponentType } from "react";
import type { CategoryId } from "@/platform/types";
import s from "./GameArt.module.css";

/**
 * Generated cover art: a field of points seeded by the game id, tinted by category.
 * Each game gets a recognisable, consistent cover without stock illustration.
 */
export function GameArt({ id, category, dim, Cover, bare }: { id: string; category: CategoryId; dim?: boolean; Cover?: ComponentType; bare?: boolean }) {
  const rng = createRng(`art:${id}`);
  const dots = Array.from({ length: 26 }, () => ({
    x: rng.range(4, 96),
    y: rng.range(8, 92),
    r: rng.range(0.6, 2.2),
    o: rng.range(0.15, 0.7),
  }));
  return (
    <div className={s.art} data-dim={dim || undefined} data-bare={bare || undefined} style={{ ["--tint" as string]: `var(--cat-${category})` }}>
      {Cover ? (
        <div className={s.cover}>
          {/* Covers are loaded on demand; the box keeps its size meanwhile, so nothing shifts. */}
          <Suspense fallback={null}>
            <Cover />
          </Suspense>
        </div>
      ) : (
      <svg className={s.field} viewBox="0 0 100 60" preserveAspectRatio="xMidYMid slice" aria-hidden>
        {dots.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y * 0.6} r={d.r} fill="currentColor" opacity={d.o} />
        ))}
      </svg>
      )}
      {!bare && (
        <span className={s.glyph}>
          <CategoryGlyph category={category} size={28} />
        </span>
      )}
    </div>
  );
}
