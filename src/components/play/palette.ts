import type { CSSProperties } from "react";
import type { CategoryId } from "@/platform/types";

/**
 * The colours a game is played in. Each game takes them from its own cover: the first hue is the cover's
 * room (panels, tiles, backdrop), the second its subject (whatever should catch the eye).
 *
 * Every hue is a family:
 *   hi, mid, lo   a panel: its lit top, its body and its thick lower edge. White text reads at 4.5:1 on all three.
 *   tint          "r, g, b" of the light along an edge, and of quiet lines and wells
 *   a, b          a bright tile, light above and deep below (big bold white text with a shadow)
 * Nothing here is near white or near black: browsers that force dark pages repaint those.
 */
export interface Hue {
  hi: string;
  mid: string;
  lo: string;
  tint: string;
  a: string;
  b: string;
}

export const HUES = {
  ruby: { hi: "#dc2a55", mid: "#b3193f", lo: "#74082a", tint: "255, 158, 180", a: "#ff6a88", b: "#d01d4e" },
  ember: { hi: "#d2401a", mid: "#b22c17", lo: "#73150c", tint: "255, 172, 128", a: "#ff7a4e", b: "#d5381a" },
  orange: { hi: "#c4530e", mid: "#a43c0a", lo: "#672208", tint: "255, 190, 128", a: "#ff9440", b: "#de4e0e" },
  amber: { hi: "#ad620a", mid: "#924806", lo: "#5c2a05", tint: "255, 198, 96", a: "#ffae2c", b: "#dd680a" },
  gold: { hi: "#97690a", mid: "#7d5006", lo: "#4f3004", tint: "252, 202, 90", a: "#f8bf2e", b: "#cf7c08" },
  lime: { hi: "#3f8412", mid: "#2f6d14", lo: "#16450f", tint: "180, 232, 110", a: "#8bd63a", b: "#2f8f2a" },
  green: { hi: "#0b8456", mid: "#086a48", lo: "#03452f", tint: "120, 236, 184", a: "#2fd291", b: "#078058" },
  teal: { hi: "#0a8088", mid: "#076672", lo: "#03424e", tint: "122, 230, 234", a: "#22cfcd", b: "#08809a" },
  ice: { hi: "#0c78b0", mid: "#0a5c98", lo: "#063a66", tint: "140, 216, 255", a: "#34bff0", b: "#0b70c0" },
  blue: { hi: "#2a66ee", mid: "#1c4cca", lo: "#10318c", tint: "150, 194, 255", a: "#5c9fff", b: "#2356dd" },
  indigo: { hi: "#5752ee", mid: "#4038ca", lo: "#261f8c", tint: "176, 180, 255", a: "#838dff", b: "#4338d8" },
  violet: { hi: "#7a4cf0", mid: "#5e33d2", lo: "#3a1a98", tint: "196, 170, 255", a: "#a47cff", b: "#622ede" },
  orchid: { hi: "#a63ade", mid: "#8526ba", lo: "#56137e", tint: "230, 168, 255", a: "#d37cff", b: "#9030ce" },
  pink: { hi: "#d02a7e", mid: "#ab1b66", lo: "#700b42", tint: "255, 164, 210", a: "#ff76b6", b: "#cf2a82" },
} as const satisfies Record<string, Hue>;

export type HueId = keyof typeof HUES;

/** Room / subject, read off each game's cover. */
const GAMES: Record<string, `${HueId}/${HueId}`> = {
  // memory
  afterimage: "orchid/teal", digits: "blue/ice", echo: "indigo/pink", floorplan: "violet/gold", hue: "indigo/orange", lastorders: "orange/blue",
  pairs: "orchid/gold", retrace: "violet/pink", rewind: "ruby/ice", safe: "blue/gold", seenit: "teal/blue", snapshot: "amber/ruby",
  spin: "indigo/gold", trail: "green/gold", tube: "ruby/blue",
  // estimation
  angle: "orange/gold", ballpark: "blue/teal", blend: "pink/violet", carom: "orange/green", deadon: "teal/gold", eclipse: "violet/gold",
  fulcrum: "teal/gold", lob: "violet/amber", midway: "ruby/gold", pour: "indigo/orange", ripple: "ice/lime", swarm: "violet/gold",
  swell: "green/gold", tick: "indigo/amber", yardstick: "blue/gold",
  // geography
  antipode: "teal/orange", borders: "blue/green", capitalrun: "ember/pink", continental: "violet/amber", crossing: "blue/amber", daylight: "orange/indigo",
  dropin: "ice/green", duenorth: "blue/amber", findflag: "ice/gold", flagrush: "ruby/gold", flags: "blue/gold", flipped: "indigo/pink",
  heading: "green/gold", landlocked: "ice/orange", landmass: "indigo/teal", localtime: "orange/indigo", nearer: "violet/blue", outline: "teal/amber",
  pinpoint: "ember/gold", shaperush: "blue/gold", truescale: "ice/pink", warmer: "indigo/orange", zoomout: "ice/violet",
  // reaction
  arrows: "pink/gold", catch: "indigo/green", clash: "violet/ruby", countup: "orange/teal", flinch: "ruby/green", fuse: "indigo/gold",
  junction: "violet/pink", parry: "blue/violet", pop: "blue/orchid", snap: "ice/gold", split: "ruby/indigo", sweetspot: "ruby/gold",
  tether: "teal/gold", twins: "pink/green", whack: "green/gold",
  // numbers
  bargain: "ice/gold", checkout: "orange/green", exactchange: "teal/gold", factor: "indigo/ice", magic: "ruby/amber", odometer: "orange/ruby",
  quickfire: "ember/gold", reckon: "indigo/pink", signs: "blue/gold", slices: "violet/teal", solve: "lime/amber", stepping: "ice/amber",
  sumup: "blue/gold", tally: "pink/gold", weighin: "ruby/gold",
  // spatial
  bisect: "indigo/orange", blocks: "ice/gold", cast: "orange/gold", fold: "pink/ruby", freehand: "indigo/orange", gears: "indigo/gold",
  inlay: "green/ruby", net: "ruby/amber", pipes: "blue/teal", reflect: "violet/gold", roll: "lime/pink", rover: "ember/gold",
  slice: "amber/ice", turn: "blue/orange", viewpoint: "violet/gold",
  // logic
  blackout: "indigo/gold", bridges: "ice/gold", campsite: "green/amber", codebreak: "ruby/amber", counterweight: "blue/gold", crowns: "teal/amber",
  gridlock: "ember/violet", haul: "blue/amber", lamplight: "indigo/amber", liars: "pink/ember", mirrors: "indigo/pink", "next-in-line": "pink/gold",
  pixels: "ice/gold", sixes: "lime/gold", thread: "indigo/ember",
  // knowledge
  bookshelf: "amber/ruby", capitals: "pink/violet", currency: "green/gold", earlier: "indigo/amber", elements: "teal/gold", epochs: "blue/green",
  factorfiction: "pink/green", formula: "orange/teal", hunch: "ruby/gold", imposter: "violet/teal", landmarks: "ice/amber", moreorless: "ice/lime",
  patent: "indigo/gold", rankit: "violet/amber", rollcall: "violet/amber",
  // arcade
  bounce: "green/gold", coil: "violet/gold", drift: "pink/indigo", flutter: "orchid/ice", grapple: "blue/pink", herd: "ice/gold",
  hopper: "teal/lime", lantern: "orange/violet", orbit: "indigo/pink", putt: "orange/green", ricochet: "blue/pink", shatter: "ruby/green",
  stack: "blue/amber", stick: "ice/pink", tilt: "ember/blue",
  // strategy
  breach: "ruby/gold", crumble: "blue/ice", detour: "ice/gold", fences: "green/indigo", fourup: "ember/indigo", leapfrog: "violet/gold",
  mill: "teal/orange", nested: "indigo/amber", salvo: "blue/orange", snare: "amber/blue", sow: "indigo/ember", span: "ice/gold",
  spill: "blue/ice", turncoat: "green/indigo", twist: "orchid/green",
  // words
  chain: "blue/gold", crack: "ice/green", dials: "indigo/green", halves: "ruby/ice", hidden: "blue/amber", jumble: "orange/gold",
  ladder: "orange/blue", linkword: "teal/amber", quartets: "indigo/gold", seek: "lime/gold", spellbound: "orchid/green", tumble: "indigo/ice",
  vowelless: "ruby/orange", weave: "violet/amber", wheel: "lime/gold",
  // sound
  clapback: "pink/teal", contour: "indigo/pink", dropout: "orchid/teal", groovebox: "ice/violet", lanes: "pink/indigo", mood: "pink/indigo",
  notecount: "orchid/teal", oddbeat: "indigo/pink", pitch: "blue/pink", refrain: "indigo/pink", rushdrag: "pink/ice", sour: "violet/lime",
  stairs: "blue/orchid", tempo: "orchid/teal", tuneup: "teal/pink",
  // observation
  headcount: "ruby/gold", kaleido: "pink/gold", lookout: "indigo/green", oddtile: "teal/blue", pairup: "green/gold", samesame: "ruby/indigo",
  shadow: "amber/indigo", shift: "blue/ruby", sleight: "ruby/violet", spot: "ember/lime", stargaze: "blue/gold", stray: "ice/teal",
  suspect: "indigo/amber", tangle: "indigo/ruby", tint: "violet/orange",};

/** For a game that is not in the list yet. */
const CATEGORY: Record<CategoryId, `${HueId}/${HueId}`> = {
  geography: "blue/amber",
  memory: "violet/pink",
  reaction: "ruby/gold",
  logic: "teal/amber",
  spatial: "ice/gold",
  observation: "indigo/gold",
  estimation: "amber/ice",
  knowledge: "blue/gold",
  words: "green/gold",
  numbers: "orange/gold",
  sound: "orchid/teal",
  arcade: "pink/gold",
  strategy: "indigo/orange",
};

export function huesOf(gameId: string, category: CategoryId): [HueId, HueId] {
  return (GAMES[gameId] ?? CATEGORY[category]).split("/") as [HueId, HueId];
}

/** One hue as --c-a, --c-b, --c-lo, --c-hi, --c, --c-t: for a piece with a colour of its own (.tile in games/kit/Stage.module.css). */
export function paint(hue: HueId): CSSProperties {
  const c = HUES[hue];
  return { "--c-hi": c.hi, "--c": c.mid, "--c-lo": c.lo, "--c-t": c.tint, "--c-a": c.a, "--c-b": c.b } as CSSProperties;
}

/** The hues on either side of a room's own. The fog behind the game mixes only these: opposite hues turn to mud where they meet. */
const BESIDE: Record<HueId, readonly [HueId, HueId]> = {
  ruby: ["pink", "orange"], ember: ["orange", "pink"], orange: ["amber", "ruby"], amber: ["orange", "gold"], gold: ["amber", "orange"],
  lime: ["green", "teal"], green: ["teal", "lime"], teal: ["ice", "green"], ice: ["blue", "teal"], blue: ["violet", "ice"],
  indigo: ["violet", "blue"], violet: ["orchid", "blue"], orchid: ["pink", "violet"], pink: ["orchid", "ruby"],
};

/** The four answer tiles of a quiz, in order. Never green or red: those mean right and wrong. */
const ANSWERS: readonly HueId[] = ["blue", "violet", "pink", "orange"];

/** Warm rooms. Gold pieces need a cool opponent there; elsewhere the computer plays pink. */
const WARM: readonly HueId[] = ["ruby", "ember", "orange", "amber", "gold", "pink", "orchid"];
/** The light a streak warms the room with. It has to be warmer than the room and stay clean on the way there: orange light over blue is grey, pink over blue is violet. */
const heatIn = (room: HueId) => (["ruby", "pink", "orchid"].includes(room) ? "#ff9a2c" : ["blue", "ice", "indigo", "violet"].includes(room) ? "#ff56b4" : ["amber", "gold"].includes(room) ? "#ff6a3c" : "#ffc433");
/** It rises from below. Gold fading over green or teal is khaki, so there it goes by way of lime. */
const heat = (room: HueId) => {
  const c = heatIn(room);
  const stops = MOOD[room] === "green" ? "#f6cd52, rgba(196, 234, 76, 0.74) 32%, rgba(104, 232, 132, 0.42) 56%, transparent 78%" : `${c}, color-mix(in srgb, ${c} 50%, transparent) 45%, transparent 74%`;
  return `radial-gradient(60% 70% at 50% 100%, ${stops})`;
};

/** A round light, brightest in the middle: its colours from the middle out, with how far each one reaches. */
const glow = (...stops: string[]) => `radial-gradient(closest-side, ${stops.join(", ")}, transparent 84%)`;
const plain = (rgb: string) => glow(`rgba(${rgb}, 0.92)`, `rgba(${rgb}, 0.4) 42%`);
const edge = (...stops: string[]) => `radial-gradient(75% 72% at 50% 50%, ${stops.join(", ")})`;

/**
 * The light a room answers with: right, almost, won and wrong. Light straight across the colour wheel from the room
 * turns grey or brown on its way out (gold over green is olive, gold over blue is grey, red over green is brown), so
 * there it goes by way of the hues between. All of it stays under the brightness that forced-dark phones turn black.
 */
const WARM_WIN = glow("#ffcb50", "rgba(255, 150, 60, 0.7) 34%", "rgba(255, 92, 160, 0.4) 60%");
const COOL_WIN = glow("#ffa6dc", "rgba(255, 110, 200, 0.75) 32%", "rgba(150, 120, 255, 0.55) 60%");
const COOL_NEAR = glow("#ffbd9a", "rgba(255, 138, 190, 0.62) 34%", "rgba(165, 128, 255, 0.4) 62%");
const RED_EDGE = edge("transparent 42%", "rgba(255, 40, 70, 0.55) 82%", "#ff2f52 110%");
const MOODS = {
  green: {
    good: plain("52, 227, 154"),
    near: glow("#f6cd52", "rgba(206, 226, 80, 0.62) 34%", "rgba(120, 230, 120, 0.4) 62%"),
    win: glow("#f6cd52", "rgba(196, 232, 78, 0.75) 30%", "rgba(80, 236, 160, 0.5) 58%"),
    miss: edge("transparent 46%", "rgba(255, 202, 60, 0.55) 66%", "rgba(255, 128, 46, 0.88) 84%", "#ff2f52 108%"),
  },
  blue: { good: plain("52, 227, 154"), near: COOL_NEAR, win: COOL_WIN, miss: edge("transparent 44%", "rgba(170, 96, 255, 0.5) 66%", "rgba(255, 60, 146, 0.85) 86%", "#ff2f52 108%") },
  violet: { good: plain("88, 230, 242"), near: COOL_NEAR, win: COOL_WIN, miss: RED_EDGE },
  pink: { good: glow("#ffc85c", "rgba(255, 150, 104, 0.66) 36%", "rgba(255, 110, 186, 0.4) 62%"), near: glow("#ffbd66", "rgba(255, 134, 92, 0.6) 36%", "rgba(255, 100, 164, 0.36) 62%"), win: WARM_WIN, miss: RED_EDGE },
  warm: { good: plain("255, 203, 74"), near: plain("255, 181, 46"), win: WARM_WIN, miss: RED_EDGE },
} as const;
const MOOD: Record<HueId, keyof typeof MOODS> = {
  lime: "green", green: "green", teal: "green", ice: "blue", blue: "blue", indigo: "violet", violet: "violet",
  orchid: "pink", pink: "pink", ruby: "pink", ember: "warm", orange: "warm", amber: "warm", gold: "warm",
};
/** Where each hue sits on the colour wheel, in degrees. */
const WHEEL: Record<HueId, number> = { ruby: 348, ember: 15, orange: 26, amber: 37, gold: 43, lime: 89, green: 156, teal: 179, ice: 196, blue: 215, indigo: 235, violet: 258, orchid: 280, pink: 332 };
/** A hit flashes in the subject's colour where that stays clean over the room, else in the room's own light. */
const hitIn = (room: HueId, subject: HueId) => {
  const apart = Math.abs(WHEEL[room] - WHEEL[subject]);
  return Math.min(apart, 360 - apart) <= 95 ? glow(HUES[subject].a, `color-mix(in srgb, ${HUES[subject].a} 40%, transparent) 42%`) : plain(HUES[room].tint);
};

/** The room's light along the top of the screen (see Fog.module.css), as one plain colour for the browser's own bars. */
export function skyOf(gameId: string, category: CategoryId): string {
  const { a, hi } = HUES[huesOf(gameId, category)[0]];
  const at = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(at(a, i) * 0.65 + at(hi, i) * 0.35).toString(16).padStart(2, "0")).join("")}`;
}

/** Amber fills the results page with panels, and as large still fields it reads as brown. There it burns more orange, and stays bright to the bottom. */
const HONEY: Hue = { hi: "#bf5806", mid: "#ad4c08", lo: "#7a2c06", tint: "255, 206, 104", a: "#ffb02e", b: "#d9600a" };

/** The room as the results page paints it. */
export function resultsRoom(gameId: string, category: CategoryId): Hue {
  const [room] = huesOf(gameId, category);
  return room === "amber" ? HONEY : HUES[room];
}

/** What is yours on the results: the subject's hue, except that gold and amber turn brown under white text. Those burn orange, or violet in a warm room. */
function yoursPaint(gameId: string, category: CategoryId): CSSProperties {
  const [room, subject] = huesOf(gameId, category);
  const warm = ["ruby", "ember", "orange", "amber", "gold", "pink"].includes(room);
  const c = HUES[subject === "gold" || subject === "amber" ? (warm ? "violet" : "orange") : subject];
  return { "--yours-hi": c.hi, "--yours": c.mid, "--yours-lo": c.lo, "--yours-tint": c.tint } as CSSProperties;
}

/** Everything the results page is painted with. */
export function resultsPaint(gameId: string, category: CategoryId): CSSProperties {
  const p = resultsRoom(gameId, category);
  return { ...playPaint(gameId, category), "--room-hi": p.hi, "--room": p.mid, "--room-lo": p.lo, "--room-tint": p.tint, "--room-a": p.a, "--room-b": p.b, ...yoursPaint(gameId, category) } as CSSProperties;
}

/** The colours as CSS variables, for the element a game is played in (PlayShell). */
export function playPaint(gameId: string, category: CategoryId): CSSProperties {
  const [room, subject] = huesOf(gameId, category);
  const p = HUES[room];
  const x = HUES[subject];
  const [y, z] = BESIDE[room];
  const light = MOODS[MOOD[room]];
  const vars: Record<string, string> = {
    "--room-hi": p.hi, "--room": p.mid, "--room-lo": p.lo, "--room-tint": p.tint, "--room-a": p.a, "--room-b": p.b,
    "--side-a": HUES[y].a, "--side-b": HUES[y].b, "--far-a": HUES[z].a, "--far-b": HUES[z].b,
    "--hero-hi": x.hi, "--hero": x.mid, "--hero-lo": x.lo, "--hero-tint": x.tint, "--hero-a": x.a, "--hero-b": x.b,
    "--good-light": light.good, "--near-light": light.near, "--win-light": light.win, "--miss-light": light.miss, "--hit-light": hitIn(room, subject), "--heat-light": heat(room),
    // Lives are red hearts, but in a red room they would drown: there they are pearl.
    ...(["ruby", "ember", "orange", "pink"].includes(room) ? { "--heart": "#fff0f4", "--heart-t": "#ffffff", "--heart-lo": p.lo } : { "--heart": "#ff4a68", "--heart-t": "#ff9eb4", "--heart-lo": "#8c0f2c" }),
  };
  // A duel: you against the computer.
  for (const [who, h] of [["you", "amber"], ["foe", WARM.includes(room) ? "ice" : "pink"]] as const) {
    const c = HUES[h];
    Object.assign(vars, { [`--${who}-a`]: c.a, [`--${who}-b`]: c.b, [`--${who}-lo`]: c.lo, [`--${who}-t`]: c.tint });
  }
  ANSWERS.forEach((h, i) => {
    vars[`--ans${i + 1}-a`] = HUES[h].a;
    vars[`--ans${i + 1}-b`] = HUES[h].b;
    vars[`--ans${i + 1}-t`] = HUES[h].tint;
  });
  return vars as CSSProperties;
}
