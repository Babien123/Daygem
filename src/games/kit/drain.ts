import type { CSSProperties } from "react";

/**
 * How a bar that drains for `ms` runs, on top of a "drain linear forwards" in its stylesheet. A slow one takes thirty
 * steps a second instead of one in every frame: each is a pixel or two, and in between nothing has to be drawn.
 */
export function drain(ms: number): CSSProperties {
  return { animationDuration: `${ms}ms`, ...(ms >= 20_000 && { animationTimingFunction: `steps(${Math.round(ms * 0.03)})` }) };
}
