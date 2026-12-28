import type { ReactNode } from "react";
import { Drawing as Known, type Picture as KnownName } from "@/games/patent/Picture";

/** The picture on each register's name plate. What another knowledge game has drawn already is borrowed from there. */
const OWN = {
  rainbow: (
    <g fill="none" strokeWidth="9">
      <path d="M10 70a40 40 0 0 1 80 0" stroke="#ff5470" />
      <path d="M19 70a31 31 0 0 1 62 0" stroke="#ffc23a" />
      <path d="M28 70a22 22 0 0 1 44 0" stroke="#46dc8e" />
      <path d="M37 70a13 13 0 0 1 26 0" stroke="#4fa8ff" />
      <path d="M8 74h16M76 74h16" stroke="#fff" strokeWidth="18" strokeLinecap="round" />
    </g>
  ),
  rings: (
    <g fill="none" strokeWidth="6.5">
      <circle cx="22" cy="42" r="16" stroke="#4fa8ff" />
      <circle cx="50" cy="42" r="16" stroke="#40306e" />
      <circle cx="78" cy="42" r="16" stroke="#ff5470" />
      <circle cx="36" cy="60" r="16" stroke="#ffc23a" />
      <circle cx="64" cy="60" r="16" stroke="#46dc8e" />
    </g>
  ),
  reindeer: (
    <>
      <path d="M34 34C22 30 16 20 18 8M22 24l-12-4M66 34c12-4 18-14 16-26M78 24l12-4" fill="none" stroke="#ffd34e" strokeWidth="6" strokeLinecap="round" />
      <path d="M30 44L10 38c0 12 8 18 20 18ZM70 44l20-6c0 12-8 18-20 18Z" fill="#a4562a" />
      <path d="M50 28c18 0 24 12 22 28-2 20-10 36-22 36S30 76 28 56c-2-16 4-28 22-28Z" fill="#c4703a" />
      <path d="M50 62c12 0 16 8 14 16-2 9-8 14-14 14s-12-5-14-14c-2-8 2-16 14-16Z" fill="#f2b98a" />
      <circle cx="39" cy="50" r="4.5" fill="#4a1e5c" />
      <circle cx="61" cy="50" r="4.5" fill="#4a1e5c" />
      <circle cx="50" cy="71" r="9" fill="#ff3f5e" />
      <circle cx="47" cy="68" r="2.8" fill="#fff" />
    </>
  ),
  ear: (
    <>
      <path d="M52 6c22 0 34 16 32 36-2 16-14 20-18 32-3 12-10 20-21 20-10 0-16-8-15-18 1-8-10-14-12-32C16 22 30 6 52 6Z" fill="#ffb48c" />
      <path d="M34 42c-1-14 8-22 19-21 12 1 18 10 15 21-2 8-10 10-10 18 0 7-4 10-9 8" fill="none" stroke="#e0693f" strokeWidth="7" strokeLinecap="round" />
      <path d="M46 40c1-6 9-6 9 0 0 5-6 6-7 12" fill="none" stroke="#e0693f" strokeWidth="5.5" strokeLinecap="round" />
    </>
  ),
  lamppost: (
    <>
      <path d="M46 40h8v50h-8Z" fill="#6a3fe0" />
      <path d="M36 88h28l5 8H31Z" fill="#6a3fe0" />
      <circle cx="50" cy="24" r="24" fill="#ffd34e" opacity="0.35" />
      <path d="M38 14h24l-5 28H43Z" fill="#ffe27a" />
      <path d="M50 14h12l-5 28h-7Z" fill="#ffc23a" />
      <path d="M34 15l16-13 16 13Z" fill="#8f6bff" />
      <path d="M41 40h18v6H41Z" fill="#8f6bff" />
      <path d="M12 92c12-8 26-6 38-2 14-5 28-5 38 2v6H12Z" fill="#fff" />
      <path d="M18 30l4 4M22 30l-4 4M80 46l5 5M85 46l-5 5M16 62l4 4M20 62l-4 4M78 16l4 4M82 16l-4 4" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  laurel: (
    <>
      {Array.from({ length: 7 }, (_, i) => (
        <g key={i} fill={i % 2 ? "#ffc23a" : "#ffe27a"}>
          <ellipse cx="50" cy="12" rx="7.5" ry="14" transform={`rotate(${-160 + i * 21} 50 52) rotate(34 50 12)`} />
          <ellipse cx="50" cy="12" rx="7.5" ry="14" transform={`rotate(${160 - i * 21} 50 52) rotate(-34 50 12)`} />
        </g>
      ))}
      <path d="M40 84l10 8 10-8v14l-10-5-10 5Z" fill="#ff5470" />
    </>
  ),
  stars: (
    <>
      <path d="M12 30L34 16 54 34 48 60 70 74 90 58" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="1 7" strokeLinecap="round" />
      {(
        [
          [12, 30, 9],
          [34, 16, 12],
          [54, 34, 15],
          [48, 60, 9],
          [70, 74, 14],
          [90, 58, 10],
        ] as const
      ).map(([x, y, r], i) => (
        <path key={i} d={`M${x} ${y - r}l${r * 0.26} ${r * 0.74}l${r * 0.74} ${r * 0.26}l${-r * 0.74} ${r * 0.26}l${-r * 0.26} ${r * 0.74}l${-r * 0.26} ${-r * 0.74}l${-r * 0.74} ${-r * 0.26}l${r * 0.74} ${-r * 0.26}Z`} fill={i % 2 ? "#ffd34e" : "#fff"} stroke={i % 2 ? "#ffd34e" : "#fff"} strokeWidth="3" strokeLinejoin="round" />
      ))}
    </>
  ),
  microphone: (
    <g transform="rotate(38 50 50)">
      <path d="M42 46h16l-4 50h-8Z" fill="#8f6bff" />
      <path d="M50 46h8l-4 50h-4Z" fill="#6a3fe0" />
      <rect x="34" y="38" width="32" height="11" rx="5.5" fill="#ffc23a" />
      <circle cx="50" cy="22" r="20" fill="#fff" />
      <path d="M50 42a20 20 0 0 0 0-40c10 8 10 32 0 40Z" fill="#c9d6ff" />
      <path d="M34 12l32 22M30 22l26 18M44 3l25 17M66 12L34 34M70 22L44 40M56 3L31 20" stroke="#9fb0f4" strokeWidth="2" />
    </g>
  ),
} satisfies Record<string, ReactNode>;

type Own = keyof typeof OWN;
type Name = Own | KnownName;

/** By a word that only that label has. The first that fits counts. */
const PLATES: readonly [RegExp, Name][] = [
  [/^The planets/, "planet"], [/moons of Jupiter/, "telescope"], [/Apollo/, "astronaut"], [/noble gases/, "bulb"], [/halogens/, "flask"], [/alkali/, "battery"], [/DNA/, "dna"],
  [/forces/, "magnet"], [/Earth's layers/, "globe"], [/middle ear/, "ear"], [/atmosphere/, "cloud"], [/rock/, "stones"], [/an atom/, "atom"], [/quark/, "galaxy"], [/Platonic/, "cube"],
  [/Triangles/, "triangle"], [/blood/, "blood"], [/rainbow/, "rainbow"], [/classical elements/, "flame"],
  [/Henry VIII/, "ring"], [/Tudor/, "crown"], [/Seven Wonders/, "pyramid"], [/Rushmore/, "peak"], [/presidents/, "scroll"], [/Yalta/, "flag"], [/emperors/, "laurel"], [/Wise Men/, "camel"],
  [/Gospels/, "book"], [/deadly sins/, "apple"], [/Fates/, "spool"], [/Gorgon/, "snake"], [/Musketeers/, "swords"], [/Pevensie/, "lamppost"], [/March sisters/, "piano"], [/Bennet/, "letter"],
  [/Brontë/, "pen"], [/Dorothy/, "heart"], [/Scrooge/, "candle"], [/Fellowship/, "volcano"], [/Hogwarts/, "castle"], [/Weasley/, "owl"], [/reindeer/, "reindeer"], [/dwarfs/, "diamond"],
  [/Turtles/, "turtle"], [/Simpson/, "television"], [/in Friends/, "coffee"], [/Scooby/, "dog"], [/Pac-Man/, "gamepad"], [/suspects/, "magnifier"], [/weapons/, "fingerprint"],
  [/Beatles/, "guitar"], [/ABBA/, "disc"], [/Queen/, "microphone"], [/Marx/, "glasses"], [/Jackson/, "gramophone"], [/Spice/, "chilli"], [/Solfège/, "music"], [/orchestra/, "violin"], [/choir/, "speech"],
  [/Olympic/, "rings"], [/chess/, "pawn"], [/deck of cards/, "cards"], [/snooker/, "snooker"], [/triathlon/, "bicycle"], [/Tennis/, "tennis"], [/golf/, "golf"],
  [/vowels/, "mouth"], [/Roman numerals/, "temple"], [/Greek alphabet/, "omega"], [/zodiac/, "stars"], [/Norse/, "hammer"], [/30 days/, "calendar"], [/NATO/, "antenna"],
];
export const emblemOf = (label: string): Name => PLATES.find(([word]) => word.test(label))?.[1] ?? "planet";

export function Emblem({ label, className }: { label: string; className?: string }) {
  const name = emblemOf(label);
  if (!(name in OWN)) return <Known of={name as KnownName} className={className} />;
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden>
      {OWN[name as Own]}
    </svg>
  );
}
