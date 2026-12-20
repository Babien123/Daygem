import type { GameMeta } from "@/platform/types";

export const bounceMeta: GameMeta = {
  id: "bounce",
  title: "Bounce",
  tagline: "Draw crystal pads for a falling ball of light. Bank it into gems and never let it drop.",
  category: "arcade",
  durationSec: 75,
  howToPlay: [
    "Swipe to draw a short crystal pad. The ball bounces off it and the pad shatters, so keep drawing. Tap for a flat pad; tilt a swipe to send the ball sideways.",
    "Steer the ball into gems. Several gems in one flight chain up to x4 points; gold gems are worth four times as much. On a keyboard, ← ↑ → put a pad just under the ball.",
    "Letting the ball fall out of the bottom or hitting a red thorn costs a life. You have three, and 75 seconds. Today's gems are the same for everyone.",
  ],
};
