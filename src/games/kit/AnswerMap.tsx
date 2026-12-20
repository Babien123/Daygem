"use client";

import { memo, type ReactNode } from "react";
import { ATLAS_BY_NAME, toMap, WORLD } from "./atlas";
import s from "./AnswerMap.module.css";

/** The map's useful band (no Antarctica, no empty far north). */
const TOP = 18;
const BOTTOM = WORLD.height - 34;
const ASPECT = 2;

/**
 * A window around the answer: about a continent wide, so the country is big enough to see and
 * there are neighbours to recognise. Clamped to the map so it never shows empty space.
 */
function viewAround(box: [number, number, number, number] | null, at: [number, number] | null): string {
  const cx = box ? (box[0] + box[2]) / 2 : at ? at[0] : WORLD.width / 2;
  const cy = box ? (box[1] + box[3]) / 2 : at ? at[1] : WORLD.height / 2;
  const size = box ? Math.max(box[2] - box[0], (box[3] - box[1]) * ASPECT) : 0;
  const w = Math.min(WORLD.width, Math.max(380, size * 3.2));
  const h = Math.min(BOTTOM - TOP, w / ASPECT);
  const x = Math.min(Math.max(0, cx - w / 2), WORLD.width - w);
  const y = Math.min(Math.max(TOP, cy - h / 2), BOTTOM - h);
  return `${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`;
}

const Land = memo(function Land() {
  return (
    <g className={s.land}>
      {WORLD.countries.map((c) => (
        <path key={c.name} d={c.d} />
      ))}
    </g>
  );
});

function centreOf(name: string): [number, number] | null {
  const a = ATLAS_BY_NAME.get(name);
  return a ? toMap(a.c) : null;
}

/**
 * "The right answer was X", on a small world map: shown after a miss in geography games so you
 * learn where it is for next time. The answer country is filled and gets a pulsing ring (small
 * countries would be invisible otherwise); `others` are filled in a quieter tone (e.g. the country
 * you picked). `pin` marks a point such as a capital, [lon, lat].
 */
export function AnswerMap({
  answer,
  others = [],
  pin,
  caption,
  className,
  testId = "answer-map",
}: {
  answer: string;
  others?: readonly string[];
  pin?: [number, number];
  /** One short line under the map, e.g. "Correct answer: Peru". */
  caption?: ReactNode;
  className?: string;
  testId?: string;
}) {
  const shape = WORLD.countries.find((c) => c.name === answer);
  const atlas = ATLAS_BY_NAME.get(answer);
  // The window covers the answer and the other highlighted countries (e.g. the one you picked).
  const boxes = [atlas?.box, ...others.map((n) => ATLAS_BY_NAME.get(n)?.box)].filter((b): b is [number, number, number, number] => !!b);
  const box: [number, number, number, number] | null = boxes.length
    ? [Math.min(...boxes.map((b) => b[0])), Math.min(...boxes.map((b) => b[1])), Math.max(...boxes.map((b) => b[2])), Math.max(...boxes.map((b) => b[3]))]
    : null;
  const own = atlas?.box;
  const at = pin ? toMap(pin) : centreOf(answer);
  // Small countries get a ring so they can't be missed; big ones are clear from the fill.
  const small = !own || Math.max(own[2] - own[0], own[3] - own[1]) < 14;
  const ring = pin || small ? at : null;
  if (!shape && !at) return null;
  const otherShapes = others.filter((n) => n !== answer).map((n) => WORLD.countries.find((c) => c.name === n)).filter((c): c is (typeof WORLD.countries)[number] => !!c);
  return (
    <figure className={`${s.map} ${className ?? ""}`} data-testid={testId} data-answer={answer}>
      <svg viewBox={viewAround(box, at)} role="img" aria-label={`World map showing ${answer}`}>
        <Land />
        {otherShapes.map((c) => (
          <path key={c.name} d={c.d} className={s.other} />
        ))}
        {shape && <path d={shape.d} className={s.hit} />}
        {ring && (
          <g transform={`translate(${ring[0]} ${ring[1]})`}>
            {small && <circle r={12} className={s.ringPulse} />}
            {small && <circle r={8} className={s.ring} />}
            {pin && <circle r={3} className={s.pin} />}
          </g>
        )}
      </svg>
      {caption && <figcaption className={s.caption}>{caption}</figcaption>}
    </figure>
  );
}
