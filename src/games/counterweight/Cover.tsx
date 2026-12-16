import { Scale } from "./Scale";

/** Card art: a level balance, a square and a triangle against five circles. */
export function CounterweightCover() {
  return <Scale left={{ square: 1, triangle: 1 }} right={{ circle: 5 }} style={{ width: "100%", height: "100%" }} />;
}
