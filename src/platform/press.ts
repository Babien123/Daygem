/** Where the screen was last pressed, so what comes next can grow out of that spot. Null when a key did it. */
let spot: { x: number; y: number } | null = null;

if (typeof window !== "undefined") {
  window.addEventListener("pointerdown", (e) => void (spot = { x: e.clientX, y: e.clientY }), { capture: true, passive: true });
  window.addEventListener("keydown", () => void (spot = null), { capture: true, passive: true });
}

export const lastPress = () => spot;
