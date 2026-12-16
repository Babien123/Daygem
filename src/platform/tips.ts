import type { CategoryId } from "./types";

/**
 * One short, practical tip on the results screen. Game tips come first; category tips fill in.
 * The pick rotates with the run, so replays don't show the same line every time.
 */
const CATEGORY: Record<CategoryId, string[]> = {
  geography: ["Think in shapes, not names: long thin countries are usually smaller than they look.", "Maps stretch the far north. Canada, Russia and Greenland look far bigger than they are.", "Use neighbours as anchors: if you know one border, the next country is easier."],
  memory: ["Chunk it: remember three groups of three instead of nine single items.", "Say it in your head as you watch. Sound helps memory more than you'd think.", "Don't rush the first taps. Accuracy first, speed comes on its own."],
  reaction: ["Rest your finger on the screen or key, so the only thing left is the press.", "Look at the centre and let your eyes catch the change, don't hunt for it.", "Early presses cost the most. Relax your hand between tries."],
  logic: ["Start with the most constrained spot: the row, column or region with the fewest options.", "Mark what can't be true. Crossing things out makes the answer appear.", "If you're stuck, try one move and follow it through. A contradiction is progress."],
  spatial: ["Count in layers: the back row, then the middle, then the front.", "Turn the shape in your head one step at a time, never all at once.", "Hidden blocks are there if something above them is held up."],
  observation: ["Let your eyes go soft and scan the whole grid; the odd one pops out on its own.", "Compare edges and corners first. Differences hide in the middle.", "Wrong taps cost time. One extra second of looking is cheaper."],
  estimation: ["Anchor on something you know, then adjust. Your first gut number is usually close.", "Split it in half: is it more or less than half? Then halve again.", "People overestimate big counts. Shade your guess down a little."],
  knowledge: ["When unsure, rule out the impossible first, then guess between what's left.", "Dates cluster: inventions follow wars and booms. Use that as a hint.", "Your first instinct is right more often than a late switch."],
  words: ["Look for common pairs first: TH, CH, ING, ER. They unlock the rest.", "Say the clue out loud. Wordplay is easier to hear than to read.", "Skip and come back. A fresh look solves more than staring."],
  numbers: ["Check the last digit first. It rules out most wrong answers instantly.", "Round, then correct: 49 × 6 is 50 × 6 minus 6.", "Rhythm beats panic. A steady pace keeps the combo alive."],
  sound: ["Tap with the beat you feel, not the one you see.", "Hum the tune back in your head before you play it.", "Small, relaxed taps keep better time than big ones."],
  arcade: ["Watch where you're going, not where you are.", "Short inputs, early. Late corrections cause most crashes.", "Every run teaches the pattern. The third try is usually the best."],
  strategy: ["Think one move ahead for your opponent, not just for yourself.", "Corners and edges are worth more than they look.", "Don't trade a sure point now for a maybe later."],
};

const GAME: Record<string, string[]> = {
  landmass: ["Width fools the eye. Picture both countries squeezed into a square."],
  echo: ["Group the sequence into pairs as it plays. Pairs are easier to replay than singles."],
  flinch: ["Watch for the colour change, not the shape. Colour is processed faster."],
  tint: ["Scan rows from left to right. Your eyes compare neighbours better than distant tiles."],
  crowns: ["A region that fits in one row or column fixes that line for everyone else."],
  blackout: ["Clear the board row by row: press under every light that's still on in the row above."],
  quickfire: ["Odd times odd is always odd. Use parity to spot wrong answers in a blink."],
  blocks: ["Count the columns from the top view, then add the hidden blocks underneath."],
  hue: ["Name the colour in words, like 'dusty teal'. Words are easier to remember than shades."],
  thread: ["Start from the dead ends and corners: they only have one way in."],
};

export function tipFor(gameId: string, category: CategoryId, salt: number): string {
  const list = [...(GAME[gameId] ?? []), ...CATEGORY[category]];
  return list[Math.abs(salt) % list.length]!;
}
