import type { ReactNode } from "react";
import type { HueId } from "@/components/play/palette";
import { Drawing as Known, hueOf as knownHue, type Picture as KnownName } from "@/games/formula/Picture";
import type { Kind } from "./data";

/** What the magnifier shows: a sign for the kind while you guess, and something of the answer's own once it is out. */

const W = "#fff";
const G = "#ffd34e";
const O = "#ff9a2e";
const R = "#ff5470";
const P = "#ffa3c7";
const L = "#46dc8e";
const M = "#1fb873";
const B = "#b85c22";
const S = "#7fd0ff";
const N = "#3f63f0";
const T = "rgb(var(--c-t))";
const D = "var(--c-lo)";
const line = (d: string, stroke: string, strokeWidth: number, more?: { opacity?: number; strokeDasharray?: string }) => <path d={d} fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...more} />;
const around = (n: number, piece: (i: number) => ReactNode) => Array.from({ length: n }, (_, i) => <g key={i} transform={`rotate(${(i * 360) / n} 50 50)`}>{piece(i)}</g>);

const OWN = {
  gear: (
    <>
      {around(8, () => (
        <path d="M42 4h16l3 18H39Z" fill={W} />
      ))}
      <circle cx="50" cy="50" r="33" fill={W} />
      <path d="M50 17a33 33 0 0 1 0 66 42 42 0 0 0 0-66Z" fill={T} />
      <circle cx="50" cy="50" r="15" fill={G} />
      <circle cx="50" cy="50" r="7" fill={D} />
    </>
  ),
  telescope: (
    <>
      {line("M50 56L28 95M50 56l22 39M50 56v36", O, 7)}
      <g transform="rotate(-26 50 46)">
        <path d="M4 40h12v14H4Z" fill={R} />
        <path d="M14 36h42v22H14Z" fill={W} />
        <path d="M14 47h42v11H14Z" fill={T} />
        <path d="M50 30h34v34H50Z" fill={G} />
        <path d="M50 47h34v17H50Z" fill={O} />
        <path d="M84 27h8v40h-8Z" fill={S} />
      </g>
      <circle cx="50" cy="57" r="7" fill={R} />
      <path d="M18 12l2.600 6.500 6.500 2.600-6.500 2.600L18 30l-2.600-6.300-6.500-2.600 6.500-2.600Z" fill={G} />
    </>
  ),
  wheel: (
    <>
      <circle cx="50" cy="50" r="40" fill="none" stroke={B} strokeWidth="14" />
      <circle cx="50" cy="50" r="40" fill="none" stroke={O} strokeWidth="7" />
      {around(8, () => (
        <path d="M50 14v28" stroke={G} strokeWidth="6.500" />
      ))}
      <circle cx="50" cy="50" r="12" fill={O} />
      <circle cx="50" cy="50" r="5" fill={W} />
    </>
  ),
  hammer: (
    <g transform="rotate(-18 50 50)">
      <path d="M43 40h14v46a7 7 0 0 1-14 0Z" fill={B} />
      <path d="M43 58l14-6M43 70l14-6M43 82l14-6" stroke={G} strokeWidth="4" />
      <path d="M22 8h56a6 6 0 0 1 6 6v24a6 6 0 0 1-6 6H22a6 6 0 0 1-6-6V14a6 6 0 0 1 6-6Z" fill={W} />
      <path d="M16 28h68v10a6 6 0 0 1-6 6H22a6 6 0 0 1-6-6Z" fill={T} />
      <path d="M26 8h8v36h-8ZM66 8h8v36h-8Z" fill={G} />
      <path d="M52 13L42 27h7l-3 12 12-15h-7l5-11Z" fill={O} />
    </g>
  ),
  trident: (
    <g transform="rotate(14 50 50)">
      {line("M50 96V18", G, 8)}
      {line("M22 22v10c0 18 56 18 56 0V22", G, 8)}
      <path d="M50 0l9 16H41ZM22 6l8 16H14ZM78 6l8 16H70Z" fill={W} />
      {line("M40 62h20", O, 7)}
    </g>
  ),
  wings: (
    <>
      <circle cx="50" cy="22" r="17" fill={G} />
      {[1, -1].map((side) => (
        <g key={side} transform={side < 0 ? "matrix(-1 0 0 1 100 0)" : undefined}>
          <path d="M48 86C46 58 32 36 2 30c-1 12 4 18 11 22-5 0-7 1-9 3 4 8 10 11 17 13-4 1-6 2-7 4 9 9 23 14 34 14Z" fill={W} />
          <path d="M48 86C44 70 34 58 20 52c8 14 16 20 28 34Z" fill={T} />
        </g>
      ))}
      <path d="M50 58c4 0 6 12 6 24s-2 14-6 14-6-2-6-14 2-24 6-24Z" fill={O} />
    </>
  ),
  swan: (
    <>
      {line("M66 66c18-12 8-24 1-32S66 14 77 14", W, 11)}
      <circle cx="78" cy="15" r="9" fill={W} />
      <path d="M85 11l14 6-14 6Z" fill={O} />
      <circle cx="79" cy="13" r="2.400" fill={D} />
      <path d="M4 54c10 4 20-2 34-2 16 0 32 6 38 14-2 14-16 22-34 22C20 88 6 76 4 54Z" fill={W} />
      <path d="M16 62c14-4 32-2 42 8-12 10-34 8-42-8Z" fill={T} />
      {line("M2 92q8-6 16 0t16 0 16 0 16 0 16 0 16 0", S, 5)}
    </>
  ),
  can: (
    <>
      <path d="M20 16h60v68c0 14-60 14-60 0Z" fill={W} />
      <path d="M20 16h60v32H20Z" fill={R} />
      <path d="M62 16h18v68c0 5-8 8-18 9Z" fill={D} opacity="0.18" />
      <ellipse cx="50" cy="16" rx="30" ry="9" fill={T} />
      <ellipse cx="50" cy="15" rx="22" ry="5.500" fill={W} />
      <circle cx="50" cy="50" r="12" fill={G} />
      <circle cx="50" cy="50" r="7" fill={O} />
      {line("M32 76h36", R, 5)}
    </>
  ),
  glove: (
    <>
      <path d="M30 70h42v18a6 6 0 0 1-6 6H36a6 6 0 0 1-6-6Z" fill={W} />
      <path d="M30 76h42v8H30Z" fill={G} />
      <path d="M28 24C40 2 84 6 88 38c2 18-6 28-14 34H30C14 58 16 40 28 24Z" fill={R} />
      <path d="M34 30C14 26 4 40 10 54c6 10 22 10 30 0 4-8 0-20-6-24Z" fill={R} stroke={P} strokeWidth="4" />
      {line("M46 20a24 24 0 0 1 24 2", W, 6, { opacity: 0.7 })}
    </>
  ),
  mill: (
    <>
      <path d="M36 95l7-50h14l7 50Z" fill={W} />
      <path d="M50 45h7l7 50H53Z" fill={T} />
      <path d="M40 46a10 11 0 0 1 20 0Z" fill={R} />
      <path d="M45 95V80a5 5 0 0 1 10 0v15Z" fill={B} />
      <g transform="translate(0 -10) rotate(20 50 50)">
        {around(4, () => (
          <>
            <path d="M50 50V4" stroke={B} strokeWidth="4" />
            <path d="M52 8h12v32H52Z" fill={G} />
            <path d="M52 19h12M52 30h12" stroke={O} strokeWidth="3" />
          </>
        ))}
        <circle cx="50" cy="50" r="6" fill={R} />
      </g>
    </>
  ),
  ring: (
    <>
      <ellipse cx="50" cy="58" rx="36" ry="32" fill="none" stroke={O} strokeWidth="14" />
      <ellipse cx="50" cy="55" rx="36" ry="32" fill="none" stroke={G} strokeWidth="12" />
      {line("M22 42a32 28 0 0 1 16-13", W, 5)}
      <path d="M30 82q20 10 40 0" fill="none" stroke={R} strokeWidth="4" strokeDasharray="3 5" strokeLinecap="round" />
      <path d="M80 4l3.400 8.600 8.600 3.400-8.600 3.400L80 28l-3.400-8.600L68 16l8.600-3.400Z" fill={W} />
    </>
  ),
  tophat: (
    <>
      <path d="M22 12h56l-4 58H26Z" fill={N} />
      <path d="M56 12h22l-4 58H56Z" fill={D} opacity="0.3" />
      <path d="M24 46h52l-1.500 16H25.500Z" fill={R} />
      <path d="M8 66q42 14 84 0 6 0 6 8c0 10-22 16-48 16S2 84 2 74q0-8 6-8Z" fill={N} />
      <ellipse cx="50" cy="12" rx="28" ry="6" fill={S} />
      <path d="M44 48h12v12H44Z" fill={G} />
    </>
  ),
  glasses: (
    <>
      <circle cx="26" cy="54" r="20" fill={S} opacity="0.7" />
      <circle cx="74" cy="54" r="20" fill={S} opacity="0.7" />
      <circle cx="26" cy="54" r="20" fill="none" stroke={G} strokeWidth="7" />
      <circle cx="74" cy="54" r="20" fill="none" stroke={G} strokeWidth="7" />
      {line("M46 50q4-5 8 0M7 48L2 32M93 48l5-16", G, 6)}
      {line("M16 52a11 11 0 0 1 8-9M64 52a11 11 0 0 1 8-9", W, 5)}
    </>
  ),
  syringe: (
    <g transform="rotate(42 50 50)">
      <path d="M46 76h8v6h-8Z" fill={T} />
      {line("M50 82v16", W, 3.6)}
      <path d="M34 26h32v46a5 5 0 0 1-5 5H39a5 5 0 0 1-5-5Z" fill={W} />
      <path d="M39 48h22v24H39Z" fill={L} />
      <path d="M46 6h8v24h-8Z" fill={O} />
      <path d="M34 0h32v8H34ZM28 22h44v8H28Z" fill={R} />
      {line("M40 38h8M40 56h8M40 66h8", N, 3)}
    </g>
  ),
  kangaroo: (
    <>
      {line("M58 74c12 14 24 16 38 14", O, 10)}
      {line("M60 74c2 14-4 18-14 18H32", O, 11)}
      <ellipse cx="52" cy="60" rx="18" ry="28" fill={O} transform="rotate(-14 52 60)" />
      <ellipse cx="46" cy="64" rx="10" ry="18" fill={G} transform="rotate(-14 46 64)" />
      {line("M42 50L26 58", O, 7)}
      <ellipse cx="42" cy="8" rx="6" ry="14" fill={O} transform="rotate(-8 42 8)" />
      <ellipse cx="54" cy="9" rx="6" ry="14" fill={O} transform="rotate(16 54 9)" />
      <ellipse cx="54" cy="10" rx="3" ry="9" fill={P} transform="rotate(16 54 10)" />
      <path d="M52 18c10 4 10 18 2 22-10 6-28 4-34-4-2-4 2-6 8-7 6-6 14-14 24-11Z" fill={O} />
      <circle cx="21" cy="33" r="3.600" fill={D} />
      <circle cx="40" cy="25" r="3.400" fill={D} />
    </>
  ),
  platypus: (
    <>
      <path d="M72 50c8-14 20-16 27-10 2 12 0 24-4 32-8 2-18-4-23-14Z" fill={O} />
      <path d="M78 50l12 8M76 58l10 8" stroke={B} strokeWidth="3.500" strokeLinecap="round" />
      <path d="M20 56c0-18 18-26 34-26s28 10 28 24-14 24-32 24S20 72 20 56Z" fill={B} />
      <path d="M32 72c14 4 32 4 42-4-4 8-14 12-26 12-6 0-12-2-16-8Z" fill={G} />
      <path d="M32 40C16 38 2 44 1 54s14 14 30 12c6-6 6-20 1-26Z" fill={G} />
      <path d="M2 54h28" stroke={O} strokeWidth="4" strokeLinecap="round" />
      <circle cx="42" cy="46" r="4.600" fill={W} />
      <circle cx="41" cy="46" r="2.600" fill={D} />
      <path d="M34 76l-6 14h18l-2-13ZM62 77l-4 13h18l-6-16Z" fill={O} />
    </>
  ),
  chameleon: (
    <>
      {line("M2 82h96", B, 9)}
      {line("M78 58c18 4 20 20 6 22-10 0-10-12-2-12", L, 9)}
      <path d="M20 40C24 20 40 8 46 26c20-2 36 12 36 30 0 8-8 12-16 12H34C24 68 18 56 20 40Z" fill={L} />
      <path d="M46 26c20-2 36 12 36 30 0 8-8 12-16 12-2-18-8-32-20-42Z" fill={M} />
      <path d="M22 40C8 40 2 48 4 54c8 6 18 6 26 2Z" fill={L} />
      {line("M6 53h16", R, 3.6)}
      <circle cx="30" cy="38" r="9" fill={G} />
      <circle cx="28" cy="38" r="4" fill={D} />
      {line("M38 66v12M62 66v12", L, 7)}
      <path d="M50 38a4 4 0 1 0 .1 0ZM60 48a4 4 0 1 0 .1 0ZM48 52a3 3 0 1 0 .1 0Z" fill={G} />
    </>
  ),
  lily: (
    <>
      <ellipse cx="50" cy="78" rx="48" ry="16" fill={M} />
      <path d="M50 78L92 68c8 6 8 14-4 20Z" fill={S} />
      {[-62, 62, -36, 36, 0].map((a, i) => (
        <path key={a} d="M50 78C34 60 36 38 50 18c14 20 16 42 0 60Z" fill={i < 2 ? R : i < 4 ? P : W} transform={`rotate(${a} 50 78)`} />
      ))}
      <circle cx="50" cy="68" r="7" fill={G} />
    </>
  ),
};
type Own = keyof typeof OWN;
export type Picture = Own | KnownName;

const HUE: Record<Own, HueId> = {
  gear: "indigo", telescope: "indigo", wheel: "teal", hammer: "blue", trident: "blue", wings: "ice", swan: "indigo", can: "teal", glove: "blue", mill: "ice", ring: "indigo", tophat: "orchid", glasses: "violet", syringe: "violet", kangaroo: "blue", platypus: "teal", chameleon: "violet", lily: "blue",
};
export const hueOf = (picture: Picture): HueId => (picture in OWN ? HUE[picture as Own] : knownHue(picture as KnownName));

/** Neutral signs: none of them is on the board in its own round. */
export const KIND: Record<Kind, Picture> = {
  Scientist: "flask", Artist: "palette", Writer: "feather", Composer: "music", Animal: "paw", Space: "galaxy", Explorer: "compass", Leader: "crown", Myth: "lyre", Invention: "gear", Element: "atom", "Sport or game": "medal",
};

const NAME: Record<string, Picture> = {
  "Isaac Newton": "apple", "Albert Einstein": "atom", "Marie Curie": "flask", "Charles Darwin": "turtle", "Galileo Galilei": "telescope", "Nikola Tesla": "storm", "Louis Pasteur": "syringe", "Alexander Fleming": "virus", "Ada Lovelace": "laptop", "Gregor Mendel": "sunflower", "Stephen Hawking": "galaxy", "Rosalind Franklin": "dna", Archimedes: "drop",
  "Leonardo da Vinci": "painting", Michelangelo: "church", "Vincent van Gogh": "sunflower", "Pablo Picasso": "dove", "Claude Monet": "lily", Rembrandt: "candle", "Frida Kahlo": "butterfly", "Johannes Vermeer": "jug", "Salvador Dalí": "clock", "Andy Warhol": "can", "Edvard Munch": "bridge",
  "William Shakespeare": "feather", "Jane Austen": "letter", "Charles Dickens": "candle", "Leo Tolstoy": "swords", "Mark Twain": "steamer", "Agatha Christie": "magnifier", Homer: "ship", "George Orwell": "eye", "J. R. R. Tolkien": "ring", "Miguel de Cervantes": "mill", "Mary Shelley": "storm",
  "Wolfgang Amadeus Mozart": "piano", "Ludwig van Beethoven": "music", "Johann Sebastian Bach": "church", "Pyotr Ilyich Tchaikovsky": "swan", "Antonio Vivaldi": "violin", "Frédéric Chopin": "piano", "Giuseppe Verdi": "pyramid", "Richard Wagner": "ring", "George Gershwin": "tower", "Joseph Haydn": "violin",
  Giraffe: "giraffe", Octopus: "octopus", Platypus: "platypus", "Emperor penguin": "penguin", Cheetah: "cheetah", "Blue whale": "whale", "African elephant": "elephant", Bat: "bat", Honeybee: "bee", Chameleon: "chameleon", Kangaroo: "kangaroo", Owl: "owl", "Great white shark": "shark", "Polar bear": "polar",
  Mars: "planet", Jupiter: "planet", Saturn: "planet", Venus: "planet", "The Moon": "moon", "The Sun": "sun", Pluto: "moon", "Halley's Comet": "comet", Uranus: "planet", Neptune: "planet", Earth: "globe",
  "Christopher Columbus": "ship", "Ferdinand Magellan": "globe", "Roald Amundsen": "flag", "Robert Falcon Scott": "penguin", "Marco Polo": "camel", "Neil Armstrong": "moon", "Yuri Gagarin": "rocket", "Edmund Hillary": "peak", "Vasco da Gama": "ship", "Ernest Shackleton": "iceberg", "Ibn Battuta": "camel",
  Cleopatra: "pyramid", "Julius Caesar": "temple", "Napoleon Bonaparte": "hat", "Elizabeth I": "crown", "Abraham Lincoln": "tophat", "Alexander the Great": "swords", "Genghis Khan": "swords", "Winston Churchill": "tophat", "Mahatma Gandhi": "glasses", "Nelson Mandela": "dove", "Queen Victoria": "crown",
  Zeus: "storm", Thor: "hammer", Medusa: "snake", Heracles: "dumbbell", Achilles: "swords", Odin: "bird", Anubis: "pyramid", Icarus: "wings", Pandora: "crate", Prometheus: "flame", Poseidon: "trident",
  "Printing press": "book", Telephone: "phone", "Light bulb": "bulb", Wheel: "wheel", Compass: "compass", Telescope: "telescope", "Steam engine": "train", Aeroplane: "plane", "World Wide Web": "laptop", Television: "film", Vaccine: "syringe",
  Gold: "ring", Iron: "weight", Oxygen: "cloud", Hydrogen: "sun", Helium: "balloon", Carbon: "diamond", Silver: "coins", Sodium: "atom", Uranium: "atom", Neon: "bulb", Calcium: "bone",
  Football: "football", Tennis: "tennis", Basketball: "basketball", Golf: "golf", Cricket: "cricket", "Rugby union": "rugby", Baseball: "baseball", "Ice hockey": "hockey", Chess: "pawn", Boxing: "glove", Volleyball: "volleyball",
};
/** The planet and the metal share a name. */
export const pictureOf = (kind: Kind, name: string): Picture => (name === "Mercury" ? (kind === "Space" ? "planet" : "thermometer") : (NAME[name] ?? KIND[kind]));

export function Drawing({ of, className }: { of: Picture; className?: string }) {
  if (!(of in OWN)) return <Known of={of as KnownName} className={className} />;
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden>
      {OWN[of as Own]}
    </svg>
  );
}
