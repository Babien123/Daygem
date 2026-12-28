import { Scale, ScaleDefs } from "./Scale";

/** Card art: a level balance, a square and a triangle against five circles. */
export function CounterweightCover() {
  return (
    <>
      <ScaleDefs />
      <Scale left={{ square: 1, triangle: 1 }} right={{ circle: 5 }} lamp="good" style={{ width: "100%", height: "100%" }} />
    </>
  );
}
