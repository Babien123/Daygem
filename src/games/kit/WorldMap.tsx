import { memo, type ReactNode } from "react";
import { WORLD } from "./atlas";
import s from "./WorldMap.module.css";

const Countries = memo(function Countries({ hit }: { hit?: string }) {
  return (
    <>
      {WORLD.countries.map((c) => (
        <path key={c.name} d={c.d} data-hit={c.name === hit || undefined} />
      ))}
    </>
  );
});

/** A quiet world map in map units (see atlas.toMap), with an overlay layer for pins and routes. */
export function WorldMap({ viewBox, hit, children, className }: { viewBox: [number, number, number, number]; hit?: string; children?: ReactNode; className?: string }) {
  return (
    <svg viewBox={viewBox.join(" ")} className={`${s.map} ${className ?? ""}`} aria-hidden>
      <g className={s.land}>
        <Countries hit={hit} />
      </g>
      {children}
    </svg>
  );
}
