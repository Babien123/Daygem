import { geoDistance, geoInterpolate } from "d3-geo";
import atlasData from "@/games/data/atlas.json";
import { mapProjection, WORLD } from "@/games/pinpoint/logic";

/**
 * Country facts shared by the map games (Borders, Continental, Nearer, Heading, Due North).
 * Built by scripts/build-atlas-data.mjs from the same Natural Earth map as world.json.
 */

export type Continent = "Africa" | "Asia" | "Europe" | "North America" | "South America" | "Oceania";
export const CONTINENTS: readonly Continent[] = ["North America", "Europe", "Asia", "South America", "Africa", "Oceania"];

export interface AtlasCountry {
  /** Key shared with world.json. */
  name: string;
  /** Shown to players. */
  label: string;
  /** "" for transcontinental, disputed or overseas entries that are never asked. */
  cont: Continent | "";
  /** km² */
  area: number;
  /** Centroid of the main landmass, [lon, lat]. */
  c: [number, number];
  /** Box of the main landmass in world-map units. */
  box: [number, number, number, number];
  /** Land neighbours (world.json names). */
  nb: string[];
}

export const ATLAS = atlasData as AtlasCountry[];
export const ATLAS_BY_NAME = new Map(ATLAS.map((c) => [c.name, c]));
export { WORLD };

export const EARTH_R = 6371.0088;
export const kmBetween = (a: [number, number], b: [number, number]) => geoDistance(a, b) * EARTH_R;

const proj = mapProjection();
/** [lon, lat] → world-map units. */
export function toMap(p: [number, number]): [number, number] {
  return proj(p) as [number, number];
}

/** World-map units → [lon, lat], or null outside the edge of the globe. */
export function fromMap(p: [number, number]): [number, number] | null {
  const ll = proj.invert!(p) as [number, number] | null;
  if (!ll || !Number.isFinite(ll[0]) || !Number.isFinite(ll[1]) || Math.abs(ll[0]) > 180.01 || Math.abs(ll[1]) > 90) return null;
  const back = proj(ll);
  return back && Math.hypot(back[0] - p[0], back[1] - p[1]) < 1 ? ll : null;
}

/** A great-circle route as SVG path data, split where it wraps around the map edge. */
export function greatCirclePath(a: [number, number], b: [number, number], steps = 48): string {
  const f = geoInterpolate(a, b);
  return polyline(Array.from({ length: steps + 1 }, (_, i) => f(i / steps) as [number, number]));
}

/** Path data through [lon, lat] points, breaking the line at the antimeridian. */
export function polyline(pts: [number, number][]): string {
  let d = "";
  let prev: [number, number] | null = null;
  for (const p of pts) {
    const q = toMap(p);
    const jump = prev && Math.abs(q[0] - prev[0]) > WORLD.width / 2;
    d += `${!prev || jump ? "M" : "L"}${q[0].toFixed(1)},${q[1].toFixed(1)}`;
    prev = q;
  }
  return d;
}

/** A viewBox around some map points, padded and stretched to an aspect ratio (w/h). */
export function fitBox(points: [number, number][], aspect: number, padFrac = 0.12, minSize = 40): [number, number, number, number] {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of points) (x0 = Math.min(x0, x)), (y0 = Math.min(y0, y)), (x1 = Math.max(x1, x)), (y1 = Math.max(y1, y));
  let w = Math.max(x1 - x0, minSize);
  let h = Math.max(y1 - y0, minSize / aspect);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  w *= 1 + padFrac * 2;
  h *= 1 + padFrac * 2;
  if (w / h < aspect) w = h * aspect;
  else h = w / aspect;
  return [cx - w / 2, cy - h / 2, w, h];
}
