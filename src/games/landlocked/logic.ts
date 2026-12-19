import { ATLAS_BY_NAME } from "@/games/kit/atlas";
import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Landlocked: coast or no coast, as fast as you can.
 * Hand-checked lists, using world.json names. Left out on purpose: countries on the Caspian
 * (Kazakhstan, Turkmenistan, Azerbaijan: "landlocked" depends on whether it is a sea), disputed
 * places, and microstates too small for the map.
 */

export const LANDLOCKED = [
  "Afghanistan", "Armenia", "Austria", "Belarus", "Bhutan", "Bolivia", "Botswana", "Burkina Faso", "Burundi", "Central African Rep.",
  "Chad", "Czechia", "eSwatini", "Ethiopia", "Hungary", "Kyrgyzstan", "Laos", "Lesotho", "Luxembourg", "Malawi", "Mali", "Moldova",
  "Mongolia", "Nepal", "Niger", "Macedonia", "Paraguay", "Rwanda", "Serbia", "Slovakia", "S. Sudan", "Switzerland", "Tajikistan",
  "Uganda", "Uzbekistan", "Zambia", "Zimbabwe",
] as const;

/** Coastal, but it doesn't feel like it (a short coast, or a landlocked neighbourhood). */
export const SNEAKY_COAST = [
  "DR Congo", "Bosnia and Herz.", "Slovenia", "Jordan", "Iraq", "Montenegro", "Togo", "Benin", "Gambia", "Guatemala", "Belgium",
  "Lithuania", "Georgia", "Eritrea", "Djibouti", "Lebanon", "Albania", "Guinea-Bissau", "Honduras", "El Salvador", "Congo", "Cameroon",
  "Romania", "Bulgaria", "Ukraine", "Syria", "Kuwait", "Brunei", "Eq. Guinea", "Sudan", "Croatia", "Cambodia", "Guyana", "Suriname",
] as const;

export const PLAIN_COAST = [
  "Brazil", "United States", "Canada", "India", "China", "Italy", "Spain", "France", "Chile", "Argentina", "Mexico", "Germany",
  "Poland", "Norway", "Sweden", "Finland", "Portugal", "Greece", "Turkey", "Egypt", "Libya", "Algeria", "Morocco", "Tunisia",
  "Nigeria", "Ghana", "Kenya", "Tanzania", "Mozambique", "Angola", "Namibia", "South Africa", "Somalia", "Saudi Arabia", "Yemen",
  "Oman", "Iran", "Pakistan", "Bangladesh", "Myanmar", "Thailand", "Vietnam", "Malaysia", "North Korea", "South Korea", "Peru",
  "Colombia", "Venezuela", "Ecuador", "Uruguay", "Senegal", "Mauritania", "Liberia", "Côte d'Ivoire", "Netherlands", "Estonia", "Latvia",
] as const;

const WARMUP_LAND = ["Mongolia", "Switzerland", "Nepal", "Austria", "Afghanistan", "Chad", "Mali", "Czechia"];
const WARMUP_COAST = ["Brazil", "Italy", "Spain", "India", "Chile", "Mexico", "Norway", "Egypt"];

export const GAME_MS = 40_000;
export const PENALTY_MS = 1_400;
export const SPEED: SpeedCurve = { max: 60, windowMs: 2_500, fastestMs: 400, power: 1.5 };
const DECK = 80;

export const labelOf = (name: string) => ATLAS_BY_NAME.get(name)?.label ?? name;
export const continentOf = (name: string) => ATLAS_BY_NAME.get(name)?.cont || (name === "Georgia" || name === "Armenia" ? "Asia" : "");

export interface Card {
  name: string;
  landlocked: boolean;
}

export function createDeck(seed: string): Card[] {
  const rng = createRng(`landlocked:${seed}`);
  const land = rng.shuffle(WARMUP_LAND).slice(0, 3);
  const coast = rng.shuffle(WARMUP_COAST).slice(0, 3);
  const warm = rng.shuffle([...land.map((n) => ({ name: n, landlocked: true })), ...coast.map((n) => ({ name: n, landlocked: false }))]);
  const deck: Card[] = [...warm];
  const bags = { land: [] as string[], sneaky: [] as string[], plain: [] as string[] };
  const draw = (k: keyof typeof bags, all: readonly string[]) => {
    if (!bags[k].length) bags[k] = rng.shuffle(all.filter((n) => !deck.slice(-12).some((c) => c.name === n)));
    return bags[k].pop()!;
  };
  while (deck.length < DECK) {
    if (rng.next() < 0.5) deck.push({ name: draw("land", LANDLOCKED), landlocked: true });
    else deck.push({ name: rng.next() < 0.62 ? draw("sneaky", SNEAKY_COAST) : draw("plain", PLAIN_COAST), landlocked: false });
  }
  return deck;
}

export interface Answer extends RoundOutcome {
  correct: boolean;
  speed: number;
  multiplier: number;
}

/** said: true = "landlocked" */
export function scoreCall(card: Card, said: boolean, ms: number, streak: number): Answer {
  const correct = said === card.landlocked;
  if (!correct) return { correct, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  return { correct, speed, multiplier, points: Math.round((100 + speed) * multiplier), quality: 0.6 + (speed / SPEED.max) * 0.4 };
}
