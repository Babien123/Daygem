import { isWord, tierOf, type Tier } from "./words-dict";

/**
 * Extra word helpers for the newer Words games (Tumble, Chain, Weave): a hand-picked list of common
 * three-letter words (the shared lexicon only has four and five letters), and a small blocklist of words that
 * are in the lexicon but don't belong in a premium daily game (crude, adult or just unpleasant).
 */

/** Common three-letter words: everyday, clean, no abbreviations or proper nouns. */
export const THREE =
  "ACE ACT ADD ADO AGE AGO AID AIM AIR ALE ALL AND ANT ANY APE APT ARC ARE ARK ARM ART ASH ASK ATE AWE AXE " +
  "BAD BAG BAN BAR BAT BAY BED BEE BEG BET BIB BID BIG BIN BIT BOA BOB BOG BOO BOW BOX BOY BUD BUG BUN BUS BUT BUY BYE " +
  "CAB CAN CAP CAR CAT COB COD COG COT COW COY CRY CUB CUE CUP CUR CUT " +
  "DAB DAD DAM DAY DEN DEW DID DIE DIG DIM DIN DIP DOE DOG DON DOT DRY DUB DUE DUG DYE " +
  "EAR EAT EBB EEL EGG EGO ELF ELK ELM EMU END ERA EVE EWE EYE " +
  "FAD FAN FAR FAX FED FEE FEW FIB FIG FIN FIR FIT FIX FLU FLY FOE FOG FOR FOX FRY FUN FUR " +
  "GAB GAG GAP GAS GEL GEM GET GIN GNU GOD GOT GUM GUN GUT GUY GYM " +
  "HAD HAM HAS HAT HAY HEN HER HEW HEY HID HIM HIP HIS HIT HOB HOG HOP HOT HOW HUB HUE HUG HUM HUT " +
  "ICE ICY ILL IMP INK INN ION IRE IRK ITS IVY " +
  "JAB JAM JAR JAW JAY JET JIG JOB JOG JOT JOY JUG " +
  "KEG KEN KEY KID KIN KIT " +
  "LAB LAD LAG LAP LAW LAY LEA LED LEG LET LID LIE LIP LIT LOG LOT LOW " +
  "MAD MAN MAP MAT MAY MEN MET MEW MID MIX MOB MOP MOW MUD MUG MUM " +
  "NAB NAG NAP NET NEW NIB NIL NIP NOD NOR NOT NOW NUN NUT " +
  "OAK OAR OAT ODD ODE OFF OFT OIL OLD ONE OPT ORB ORE OUR OUT OVA OWE OWL OWN " +
  "PAD PAL PAN PAR PAT PAW PAY PEA PEG PEN PEP PER PET PEW PIE PIG PIN PIT PLY POD POP POT PRO PRY PUB PUN PUP PUT " +
  "RAG RAM RAN RAP RAT RAW RAY RED RIB RID RIG RIM RIP ROB ROD ROE ROT ROW RUB RUG RUM RUN RUT RYE " +
  "SAD SAG SAP SAT SAW SAY SEA SEE SET SEW SHE SHY SIN SIP SIR SIS SIT SIX SKI SKY SLY SOB SOD SON SOW SOY SPA SPY STY SUB SUM SUN " +
  "TAB TAG TAN TAP TAR TEA TEE TEN THE TIE TIN TIP TOE TON TOO TOP TOW TOY TRY TUB TUG TWO " +
  "URN USE " +
  "VAN VAT VET VIA VIE VOW " +
  "WAD WAG WAR WAS WAX WAY WEB WED WEE WET WHO WHY WIG WIN WIT WOE WOK WON WOO WOW " +
  "YAK YAM YAP YEA YEN YES YET YEW YOU " +
  "ZAP ZEN ZIP ZOO";

/** Words in the shared lexicon we never accept or show: crude, adult or slurs. */
export const BLOCKED = new Set(
  (
    "CUMS DAMN DAMNS PRICK PRICKS NUDE NUDER NUDES PUKE PUKED PUKES PUKEY LEWD BONG BONGS TOKE TOKES PEE PEES PEED LUST LUSTS LUSTY FECES " +
    "TURD TURDS CRAP CRAPS DICK DICKS COCK COCKS ARSE BOOB BOOBS PIMP PIMPS HOMO DYKE FAGS FAG SLUT WHORE PORN SEXY RAPE RAPED RAPES " +
    "NAZI NAZIS SPERM SEMEN ANAL ANUS ORGY TITS TIT TWAT PISS PISSY HELL HELLS BITCH WANK POOP POOPS SNOT PERV KINKY HORNY BONER SMUT LYNCH BARF BARFS"
  ).split(" "),
);

/** Fine to accept when a player types them, but never generated as puzzle content (dark, crude-ish or awkward). */
export const SOFT = new Set(
  (
    "BALLS SCREW SCREWS STRIP STRIPS DUNG DUNGS JERK JERKS JERKY BUTT BUTTS HUMP HUMPS GAYS SEXES KILL KILLS GUNS GUN DOPE DOPED DOPES DOPEY " +
    "NARC NARCS NARK STONED POOH GROPE KINK KINKS RACY DRUGS HOOCH BOOZE BOOZY BRA BRAS SUCKS LOSER LOSERS IDIOT MORON DUMB WIMP WUSS CORPSE " +
    "SLAY GORE GORY STAB STABS NUKE NUKES BOMB BOMBS DIE DIED DIES DEAD DEATH SIN SINS GOD GODS FATTY OBESE CRACK BLOOD UGLY HATE HATES"
  ).split(" "),
);

export const isClean = (w: string) => !BLOCKED.has(w.toUpperCase());
/** Clean enough to put in front of a player as generated content. */
export const isNice = (w: string) => isClean(w) && !SOFT.has(w.toUpperCase());

let three: Set<string> | null = null;
export function threeSet(): Set<string> {
  if (!three) three = new Set(THREE.split(" ").filter((w) => !BLOCKED.has(w)));
  return three;
}

/** A word our games accept: 3 letters from THREE, or 4/5 letters from the shared lexicon, and never blocked. */
export function isPlayable(w: string, minLen = 3): boolean {
  const u = w.toUpperCase();
  if (u.length < minLen || u.length > 5 || !isClean(u)) return false;
  return u.length === 3 ? threeSet().has(u) : isWord(u);
}

/** Tier for scoring/curation: three-letter words count as common. */
export function tierOfPlayable(w: string): Tier | undefined {
  const u = w.toUpperCase();
  if (!isPlayable(u)) return undefined;
  return u.length === 3 ? 0 : tierOf(u);
}
