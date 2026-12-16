import type React from "react";
import { Stack } from "./Stack";

/** Card art: a small isometric stack. */
export function BlocksCover() {
  return (
    <div
      style={
        {
          width: "100%", height: "100%", display: "grid", placeItems: "center",
          "--blocks-floor": "#15151b", "--blocks-grid": "#2a2a33", "--blocks-edge": "#0c1416",
          "--blocks-top": "#8fd6dc", "--blocks-right": "#3f7f85", "--blocks-left": "#285559",
        } as React.CSSProperties
      }
    >
      <Stack heights={[[3, 2, 1], [2, 1, 1], [1, 1, 0]]} style={{ width: "78%", height: "90%" }} />
    </div>
  );
}
