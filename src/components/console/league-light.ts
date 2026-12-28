/**
 * The light behind the You pages takes its colours from your league (Quartz first, Diamond last), so
 * moving up a tier changes the whole room. Two colours per tier and the mid tone under them; the Ambient backdrop
 * reads them, and the panels' hues (globals.css) follow html[data-league].
 */
export const LEAGUE_LIGHT: readonly (readonly [string, string, string])[] = [
  ["150, 96, 255", "40, 160, 235", "#4a2cb4"], // Quartz: violet and ice
  ["245, 140, 40", "235, 70, 120", "#a83a3c"], // Topaz: amber and rose
  ["180, 70, 245", "240, 70, 180", "#7a2ab0"], // Amethyst: purple and magenta
  ["20, 180, 120", "36, 150, 215", "#0f6f74"], // Emerald: green and teal
  ["50, 110, 255", "50, 190, 235", "#2350c4"], // Sapphire: deep blue and cyan
  ["240, 50, 90", "245, 130, 60", "#a82850"], // Ruby: red and ember
  ["70, 185, 235", "160, 130, 250", "#3a68c0"], // Diamond: ice and lilac
];

/** The panels' hue (data-hue inside .you, globals.css) of each league and its stone. */
export const LEAGUE_HUE = ["violet", "ember", "orchid", "green", "blue", "ruby", "ice"] as const;

/** One league's light as --a, --b and --floor, for a surface that isn't in your own league's. */
export const roomLight = (tier: number) => {
  const [a, b, floor] = LEAGUE_LIGHT[tier]!;
  return { ["--a" as string]: a, ["--b" as string]: b, ["--floor" as string]: floor };
};

/** Turns the You light and the panels' hues to this league. */
export function applyLeagueLight(tier: number) {
  const [a, b, floor] = LEAGUE_LIGHT[tier] ?? LEAGUE_LIGHT[0]!;
  const root = document.documentElement;
  // Setting these makes the browser restyle the whole page: only when they really change.
  if (root.style.getPropertyValue("--you-a") === a) return;
  root.style.setProperty("--you-a", a);
  root.style.setProperty("--you-b", b);
  root.style.setProperty("--you-floor", floor);
  root.dataset.league = String(tier);
}
