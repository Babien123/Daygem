import type { CategoryId } from "./types";

export interface Category {
  id: CategoryId;
  label: string;
  /** One line, shown on chips and tiles. */
  blurb: string;
  /** What kind of games live here, shown on hover and on the category page. */
  description: string;
  /** Headline on the category page. */
  tagline: string;
  /** Three skills the category trains, shown as pills on the category page. */
  trains: [string, string, string];
}

export const CATEGORIES: readonly Category[] = [
  { id: "geography", label: "Geography", blurb: "Know the world, roughly to scale.", description: "Maps, borders and real sizes. Find hidden countries, name neighbours, aim a compass and judge which is bigger or closer.", tagline: "Know where everything is, and how big.", trains: ["Maps", "Borders", "Direction"] },
  { id: "memory", label: "Memory", blurb: "Hold it in mind for one more second.", description: "Sequences, colours, numbers and patterns. See it once, then bring it back.", tagline: "See it once, bring it back.", trains: ["Sequences", "Colours", "Patterns"] },
  { id: "reaction", label: "Reaction", blurb: "Fast hands, calm mind.", description: "Pure speed and nerve. Wait for the signal, hit the target, don't flinch early.", tagline: "Wait for it. Then be first.", trains: ["Speed", "Timing", "Nerve"] },
  { id: "logic", label: "Logic", blurb: "Find the rule behind the pattern.", description: "Small puzzles with one clean answer. Paths, placements and the next number in line.", tagline: "One clean answer, if you can find it.", trains: ["Deduction", "Patterns", "Planning"] },
  { id: "spatial", label: "Spatial", blurb: "Rotate, fold and route in your head.", description: "Shapes in your head. Cut, draw, fold and turn things until they line up.", tagline: "Turn it over in your head.", trains: ["Rotation", "Shapes", "Paths"] },
  { id: "observation", label: "Observation", blurb: "Notice what others miss.", description: "Spot the odd one out, follow the shuffle, count at a glance.", tagline: "Notice what everyone else misses.", trains: ["Detail", "Focus", "Change"] },
  { id: "estimation", label: "Estimation", blurb: "Trust your gut, then check it.", description: "No exact answers, only closer ones. Time, distance and amounts by feel.", tagline: "Close enough is the whole game.", trains: ["Gut feel", "Time", "Amounts"] },
  { id: "knowledge", label: "Knowledge", blurb: "What you know, under time pressure.", description: "Facts about the world, against the clock. Populations, rankings and more.", tagline: "What you know, against the clock.", trains: ["Facts", "History", "Science"] },
  { id: "words", label: "Words", blurb: "Links, groups and letters.", description: "Word puzzles. Find what connects things and sort them into groups.", tagline: "Letters, links and the right spelling.", trains: ["Vocabulary", "Links", "Spelling"] },
  { id: "numbers", label: "Numbers", blurb: "Quick sums, sharp head.", description: "Mental arithmetic at speed. Hit the target, check the sum, keep the streak.", tagline: "Quick sums, sharp head.", trains: ["Mental maths", "Speed", "Accuracy"] },
  { id: "sound", label: "Sound & Rhythm", blurb: "Play with the sound on.", description: "Listen closely. Keep the beat, hear which note is higher and play a tune back from memory. Best with sound on.", tagline: "Play with your ears.", trains: ["Rhythm", "Pitch", "Harmony"] },
  { id: "arcade", label: "Arcade", blurb: "Short, sharp and replayable.", description: "One-button skill games. Timing, precision and one more go.", tagline: "One button. One more go.", trains: ["Timing", "Precision", "Reflexes"] },
  { id: "strategy", label: "Strategy", blurb: "Plan a few moves ahead.", description: "Turn-based games against the computer: flip the board, close the boxes, build a town, defend the road and win the auction.", tagline: "Plan ahead, outsmart the computer.", trains: ["Planning", "Risk", "Tactics"] },
] as const;

/** Order used where only a few categories fit (the home page shows the first six). */
export const POPULAR: readonly CategoryId[] = ["geography", "memory", "reaction", "words", "arcade", "logic", "strategy", "knowledge", "numbers", "spatial", "observation", "estimation", "sound"];

export const categoryHref = (id: CategoryId) => `/categories/${id}`;

export function categoryById(id: CategoryId): Category {
  const c = CATEGORIES.find((x) => x.id === id);
  if (!c) throw new Error(`Unknown category ${id}`);
  return c;
}

/** Category colours as plain hex (the CSS has them as --cat-<id>), for canvas drawing. */
const COLORS: Record<CategoryId, string> = {
  geography: "#6fa8dc", estimation: "#d9a35b", memory: "#c98bd9", reaction: "#e07a6a", logic: "#7fc4a6", knowledge: "#c7b66a", observation: "#8b7cf6",
  strategy: "#9aa7c7", arcade: "#e08fb0", spatial: "#6cc2c9", words: "#a8cf6e", numbers: "#f0c866", sound: "#ec6fd6",
};
export const categoryColor = (id: CategoryId) => COLORS[id] ?? "#8b7cf6";
