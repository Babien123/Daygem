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
 * Nothing here is near white or near black: browsers that force dark pages repaint those (his phone does).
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

/** Warm rooms. Gold pieces need a cool opponent there (elsewhere the computer plays pink), and a right answer blooms in gold: green light over orange or pink turns brown. */
const WARM: readonly HueId[] = ["ruby", "ember", "orange", "amber", "gold", "pink", "orchid"];
/** The light a streak warms the room with. It has to be warmer than the room and stay clean on the way there: orange light over blue is grey, pink over blue is violet. */
const heatIn = (room: HueId) => (["ruby", "pink", "orchid"].includes(room) ? "#ff9a2c" : ["blue", "ice", "indigo", "violet"].includes(room) ? "#ff56b4" : ["amber", "gold"].includes(room) ? "#ff6a3c" : "#ffc433");

/** The colours as CSS variables, for the element a game is played in (PlayShell). */
export function playPaint(gameId: string, category: CategoryId): CSSProperties {
  const [room, subject] = huesOf(gameId, category);
  const p = HUES[room];
  const x = HUES[subject];
  const [y, z] = BESIDE[room];
  const vars: Record<string, string> = {
    "--room-hi": p.hi, "--room": p.mid, "--room-lo": p.lo, "--room-tint": p.tint, "--room-a": p.a, "--room-b": p.b,
    "--side-a": HUES[y].a, "--side-b": HUES[y].b, "--far-a": HUES[z].a, "--far-b": HUES[z].b,
    "--hero-hi": x.hi, "--hero": x.mid, "--hero-lo": x.lo, "--hero-tint": x.tint, "--hero-a": x.a, "--hero-b": x.b,
    "--bloom": WARM.includes(room) ? "#ffcb4a" : "#34e39a",
    "--heat-light": heatIn(room),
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
