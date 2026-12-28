/** The six flood colours. How they look is in Spill.module.css (.kind); a small shape per colour (Pools.tsx) tells them apart without hue. */
export const SPILL_NAMES = ["Ruby", "Amber", "Jade", "Sky", "Violet", "Pearl"] as const;

/**
 * The same colours for the bar between the two counters: light above, deep below, and "r, g, b" of the lit edge.
 * It is CSS paint, so pearl is dimmed: phones that force dark pages paint anything nearer white black.
 */
export const SPILL_BAR = [
  ["#ff6a80", "#d8264a", "255, 158, 175"],
  ["#ffb93a", "#dd7d0c", "250, 196, 90"],
  ["#35d79c", "#0c9468", "120, 235, 190"],
  ["#4fbcf8", "#1477cf", "140, 214, 255"],
  ["#b283ff", "#7238dc", "208, 176, 255"],
  ["#c8c2e6", "#978cc8", "204, 198, 232"],
] as const;
