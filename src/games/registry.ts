import { DAILY_POOL } from "@/platform/daily-pool";
import type { CatalogGame, PlayableGame } from "@/platform/types";
import { HeadcountCover } from "./headcount/Cover";
import { headcountMeta } from "./headcount/meta";
import { LandmassCover } from "./landmass/Cover";
import { PinpointCover } from "./pinpoint/Cover";
import { HeadcountGame } from "./headcount/HeadcountGame";
import { landmassMeta } from "./landmass/meta";
import { LandmassGame } from "./landmass/LandmassGame";
import { pinpointMeta } from "./pinpoint/meta";
import { PinpointGame } from "./pinpoint/PinpointGame";
import { BisectCover } from "./bisect/Cover";
import { BisectGame } from "./bisect/BisectGame";
import { bisectMeta } from "./bisect/meta";
import { CounterweightCover } from "./counterweight/Cover";
import { CounterweightGame } from "./counterweight/CounterweightGame";
import { counterweightMeta } from "./counterweight/meta";
import { SleightCover } from "./sleight/Cover";
import { sleightMeta } from "./sleight/meta";
import { SleightGame } from "./sleight/SleightGame";
import { EchoCover } from "./echo/Cover";
import { EchoGame } from "./echo/EchoGame";
import { echoMeta } from "./echo/meta";
import { FlinchCover } from "./flinch/Cover";
import { FlinchGame } from "./flinch/FlinchGame";
import { flinchMeta } from "./flinch/meta";
import { WarmerCover } from "./warmer/Cover";
import { warmerMeta } from "./warmer/meta";
import { WarmerGame } from "./warmer/WarmerGame";
import { TrueScaleCover } from "./truescale/Cover";
import { trueScaleMeta } from "./truescale/meta";
import { TrueScaleGame } from "./truescale/TrueScaleGame";
import { PopCover } from "./pop/Cover";
import { popMeta } from "./pop/meta";
import { PopGame } from "./pop/PopGame";
import { FreehandCover } from "./freehand/Cover";
import { FreehandGame } from "./freehand/FreehandGame";
import { freehandMeta } from "./freehand/meta";
import { HueCover } from "./hue/Cover";
import { HueGame } from "./hue/HueGame";
import { hueMeta } from "./hue/meta";
import { ThreadCover } from "./thread/Cover";
import { threadMeta } from "./thread/meta";
import { ThreadGame } from "./thread/ThreadGame";
import { MoreOrLessCover } from "./moreorless/Cover";
import { moreOrLessMeta } from "./moreorless/meta";
import { MoreOrLessGame } from "./moreorless/MoreOrLessGame";
import { DigitsCover } from "./digits/Cover";
import { digitsMeta } from "./digits/meta";
import { DigitsGame } from "./digits/DigitsGame";
import { TrailCover } from "./trail/Cover";
import { trailMeta } from "./trail/meta";
import { TrailGame } from "./trail/TrailGame";
import { AfterimageCover } from "./afterimage/Cover";
import { AfterimageGame } from "./afterimage/AfterimageGame";
import { afterimageMeta } from "./afterimage/meta";
import { BallparkCover } from "./ballpark/Cover";
import { BallparkGame } from "./ballpark/BallparkGame";
import { ballparkMeta } from "./ballpark/meta";
import { NextInLineCover } from "./nextinline/Cover";
import { NextInLineGame } from "./nextinline/NextInLineGame";
import { nextInLineMeta } from "./nextinline/meta";
import { FoldCover } from "./fold/Cover";
import { FoldGame } from "./fold/FoldGame";
import { foldMeta } from "./fold/meta";
import { DeadOnCover } from "./deadon/Cover";
import { DeadOnGame } from "./deadon/DeadOnGame";
import { deadOnMeta } from "./deadon/meta";

import { TintCover } from "./tint/Cover";
import { TintGame } from "./tint/TintGame";
import { tintMeta } from "./tint/meta";
import { ClashCover } from "./clash/Cover";
import { ClashGame } from "./clash/ClashGame";
import { clashMeta } from "./clash/meta";
import { OutlineCover } from "./outline/Cover";
import { OutlineGame } from "./outline/OutlineGame";
import { outlineMeta } from "./outline/meta";
import { RankItCover } from "./rankit/Cover";
import { RankItGame } from "./rankit/RankItGame";
import { rankItMeta } from "./rankit/meta";
import { SumUpCover } from "./sumup/Cover";
import { SumUpGame } from "./sumup/SumUpGame";
import { sumUpMeta } from "./sumup/meta";
import { TurnCover } from "./turn/Cover";
import { TurnGame } from "./turn/TurnGame";
import { turnMeta } from "./turn/meta";
import { StackCover } from "./stack/Cover";
import { StackGame } from "./stack/StackGame";
import { stackMeta } from "./stack/meta";
import { QuartetsCover } from "./quartets/Cover";
import { QuartetsGame } from "./quartets/QuartetsGame";
import { quartetsMeta } from "./quartets/meta";
import { CrownsCover } from "./crowns/Cover";
import { CrownsGame } from "./crowns/CrownsGame";
import { crownsMeta } from "./crowns/meta";
import { QuickfireCover } from "./quickfire/Cover";
import { QuickfireGame } from "./quickfire/QuickfireGame";
import { quickfireMeta } from "./quickfire/meta";

import { TempoCover } from "./tempo/Cover";
import { TempoGame } from "./tempo/TempoGame";
import { tempoMeta } from "./tempo/meta";
import { PitchCover } from "./pitch/Cover";
import { PitchGame } from "./pitch/PitchGame";
import { pitchMeta } from "./pitch/meta";
import { RefrainCover } from "./refrain/Cover";
import { RefrainGame } from "./refrain/RefrainGame";
import { refrainMeta } from "./refrain/meta";

import { DriftCover } from "./drift/Cover";
import { DriftGame } from "./drift/DriftGame";
import { driftMeta } from "./drift/meta";
import { RicochetCover } from "./ricochet/Cover";
import { RicochetGame } from "./ricochet/RicochetGame";
import { ricochetMeta } from "./ricochet/meta";

import { SeekCover } from "./seek/Cover";
import { SeekGame } from "./seek/SeekGame";
import { seekMeta } from "./seek/meta";
import { JumbleCover } from "./jumble/Cover";
import { JumbleGame } from "./jumble/JumbleGame";
import { jumbleMeta } from "./jumble/meta";
import { SwarmCover } from "./swarm/Cover";
import { SwarmGame } from "./swarm/SwarmGame";
import { swarmMeta } from "./swarm/meta";
import { CapitalsCover } from "./capitals/Cover";
import { CapitalsGame } from "./capitals/CapitalsGame";
import { capitalsMeta } from "./capitals/meta";
import { TurncoatCover } from "./turncoat/Cover";
import { TurncoatGame } from "./turncoat/TurncoatGame";
import { turncoatMeta } from "./turncoat/meta";
import { FencesCover } from "./fences/Cover";
import { FencesGame } from "./fences/FencesGame";
import { fencesMeta } from "./fences/meta";
import { OutpostCover } from "./outpost/Cover";
import { OutpostGame } from "./outpost/OutpostGame";
import { outpostMeta } from "./outpost/meta";
import { SiegeCover } from "./siege/Cover";
import { SiegeGame } from "./siege/SiegeGame";
import { siegeMeta } from "./siege/meta";
import { AuctionCover } from "./auction/Cover";
import { AuctionGame } from "./auction/AuctionGame";
import { auctionMeta } from "./auction/meta";
import { SweetSpotCover } from "./sweetspot/Cover";
import { SweetSpotGame } from "./sweetspot/SweetSpotGame";
import { sweetSpotMeta } from "./sweetspot/meta";
import { SnapCover } from "./snap/Cover";
import { SnapGame } from "./snap/SnapGame";
import { snapMeta } from "./snap/meta";
import { MoodCover } from "./mood/Cover";
import { MoodGame } from "./mood/MoodGame";
import { moodMeta } from "./mood/meta";
import { ClapbackCover } from "./clapback/Cover";
import { ClapbackGame } from "./clapback/ClapbackGame";
import { clapbackMeta } from "./clapback/meta";
import { OrbitCover } from "./orbit/Cover";
import { OrbitGame } from "./orbit/OrbitGame";
import { orbitMeta } from "./orbit/meta";
import { HopperCover } from "./hopper/Cover";
import { HopperGame } from "./hopper/HopperGame";
import { hopperMeta } from "./hopper/meta";
import { AngleCover } from "./angle/Cover";
import { AngleGame } from "./angle/AngleGame";
import { angleMeta } from "./angle/meta";
import { TickCover } from "./tick/Cover";
import { TickGame } from "./tick/TickGame";
import { tickMeta } from "./tick/meta";
import { TallyCover } from "./tally/Cover";
import { TallyGame } from "./tally/TallyGame";
import { tallyMeta } from "./tally/meta";
import { WeighInCover } from "./weighin/Cover";
import { WeighInGame } from "./weighin/WeighInGame";
import { weighInMeta } from "./weighin/meta";
import { OddTileCover } from "./oddtile/Cover";
import { OddTileGame } from "./oddtile/OddTileGame";
import { oddTileMeta } from "./oddtile/meta";
import { ShiftCover } from "./shift/Cover";
import { ShiftGame } from "./shift/ShiftGame";
import { shiftMeta } from "./shift/meta";
import { ElementsCover } from "./elements/Cover";
import { ElementsGame } from "./elements/ElementsGame";
import { elementsMeta } from "./elements/meta";
import { EarlierCover } from "./earlier/Cover";
import { EarlierGame } from "./earlier/EarlierGame";
import { earlierMeta } from "./earlier/meta";
import { LinkwordCover } from "./linkword/Cover";
import { LinkwordGame } from "./linkword/LinkwordGame";
import { linkwordMeta } from "./linkword/meta";
import { SpellboundCover } from "./spellbound/Cover";
import { SpellboundGame } from "./spellbound/SpellboundGame";
import { spellboundMeta } from "./spellbound/meta";
import { BlackoutCover } from "./blackout/Cover";
import { BlackoutGame } from "./blackout/BlackoutGame";
import { blackoutMeta } from "./blackout/meta";
import { BlocksCover } from "./blocks/Cover";
import { BlocksGame } from "./blocks/BlocksGame";
import { blocksMeta } from "./blocks/meta";
import { ReckonCover } from "./reckon/Cover";
import { ReckonGame } from "./reckon/ReckonGame";
import { reckonMeta } from "./reckon/meta";

import { BordersCover } from "./borders/Cover";
import { BordersGame } from "./borders/BordersGame";
import { bordersMeta } from "./borders/meta";
import { NearerCover } from "./nearer/Cover";
import { NearerGame } from "./nearer/NearerGame";
import { nearerMeta } from "./nearer/meta";
import { HeadingCover } from "./heading/Cover";
import { HeadingGame } from "./heading/HeadingGame";
import { headingMeta } from "./heading/meta";
import { DueNorthCover } from "./duenorth/Cover";
import { DueNorthGame } from "./duenorth/DueNorthGame";
import { dueNorthMeta } from "./duenorth/meta";
import { ContinentalCover } from "./continental/Cover";
import { ContinentalGame } from "./continental/ContinentalGame";
import { continentalMeta } from "./continental/meta";

import { ShapeRushCover } from "./shaperush/Cover";
import { ShapeRushGame } from "./shaperush/ShapeRushGame";
import { shapeRushMeta } from "./shaperush/meta";
import { CapitalRunCover } from "./capitalrun/Cover";
import { CapitalRunGame } from "./capitalrun/CapitalRunGame";
import { capitalRunMeta } from "./capitalrun/meta";
import { LocalTimeCover } from "./localtime/Cover";
import { LocalTimeGame } from "./localtime/LocalTimeGame";
import { localTimeMeta } from "./localtime/meta";

/**
 * The only list of games the platform knows about.
 * Live games are playable. Concepts are shown honestly as "in development".
 * Only games in DAILY_POOL (src/platform/daily-pool.ts) enter the Daily Set: one per featured
 * category (SITE.dailyFeatured: geography, memory), and the rest rotate through the last slot.
 */
const ENTRIES: readonly CatalogGame[] = [
  { ...landmassMeta, status: "live", View: LandmassGame, Cover: LandmassCover },
  { ...warmerMeta, status: "live", View: WarmerGame, Cover: WarmerCover },
  { ...trueScaleMeta, status: "live", View: TrueScaleGame, Cover: TrueScaleCover },
  { ...bordersMeta, status: "live", View: BordersGame, Cover: BordersCover },
  { ...nearerMeta, status: "live", View: NearerGame, Cover: NearerCover },
  { ...headingMeta, status: "live", View: HeadingGame, Cover: HeadingCover },
  { ...dueNorthMeta, status: "live", View: DueNorthGame, Cover: DueNorthCover },
  { ...continentalMeta, status: "live", View: ContinentalGame, Cover: ContinentalCover },
  { ...shapeRushMeta, status: "live", View: ShapeRushGame, Cover: ShapeRushCover },
  { ...capitalRunMeta, status: "live", View: CapitalRunGame, Cover: CapitalRunCover },
  { ...localTimeMeta, status: "live", View: LocalTimeGame, Cover: LocalTimeCover },
  { ...echoMeta, status: "live", View: EchoGame, Cover: EchoCover },
  { ...hueMeta, status: "live", View: HueGame, Cover: HueCover },
  { ...flinchMeta, status: "live", View: FlinchGame, Cover: FlinchCover },
  { ...popMeta, status: "live", View: PopGame, Cover: PopCover },
  { ...threadMeta, status: "live", View: ThreadGame, Cover: ThreadCover },
  { ...freehandMeta, status: "live", View: FreehandGame, Cover: FreehandCover },
  { ...moreOrLessMeta, status: "live", View: MoreOrLessGame, Cover: MoreOrLessCover },
  { ...afterimageMeta, status: "live", View: AfterimageGame, Cover: AfterimageCover },
  { ...ballparkMeta, status: "live", View: BallparkGame, Cover: BallparkCover },
  { ...nextInLineMeta, status: "live", View: NextInLineGame, Cover: NextInLineCover },
  { ...foldMeta, status: "live", View: FoldGame, Cover: FoldCover },
  { ...deadOnMeta, status: "live", View: DeadOnGame, Cover: DeadOnCover },
  { ...bisectMeta, status: "live", View: BisectGame, Cover: BisectCover },
  { ...sleightMeta, status: "live", View: SleightGame, Cover: SleightCover },
  { ...tintMeta, status: "live", View: TintGame, Cover: TintCover },
  { ...clashMeta, status: "live", View: ClashGame, Cover: ClashCover },
  { ...outlineMeta, status: "live", View: OutlineGame, Cover: OutlineCover },
  { ...rankItMeta, status: "live", View: RankItGame, Cover: RankItCover },
  { ...sumUpMeta, status: "live", View: SumUpGame, Cover: SumUpCover },
  { ...turnMeta, status: "live", View: TurnGame, Cover: TurnCover },
  { ...stackMeta, status: "live", View: StackGame, Cover: StackCover },
  { ...quartetsMeta, status: "live", View: QuartetsGame, Cover: QuartetsCover },
  { ...crownsMeta, status: "live", View: CrownsGame, Cover: CrownsCover },
  { ...quickfireMeta, status: "live", View: QuickfireGame, Cover: QuickfireCover },
  { ...tempoMeta, status: "live", View: TempoGame, Cover: TempoCover },
  { ...pitchMeta, status: "live", View: PitchGame, Cover: PitchCover },
  { ...refrainMeta, status: "live", View: RefrainGame, Cover: RefrainCover },
  { ...driftMeta, status: "live", View: DriftGame, Cover: DriftCover },
  { ...ricochetMeta, status: "live", View: RicochetGame, Cover: RicochetCover },
  { ...seekMeta, status: "live", View: SeekGame, Cover: SeekCover },
  { ...jumbleMeta, status: "live", View: JumbleGame, Cover: JumbleCover },
  { ...swarmMeta, status: "live", View: SwarmGame, Cover: SwarmCover },
  { ...capitalsMeta, status: "live", View: CapitalsGame, Cover: CapitalsCover },
  { ...reckonMeta, status: "live", View: ReckonGame, Cover: ReckonCover },
  { ...turncoatMeta, status: "live", View: TurncoatGame, Cover: TurncoatCover },
  { ...fencesMeta, status: "live", View: FencesGame, Cover: FencesCover },
  { ...outpostMeta, status: "live", View: OutpostGame, Cover: OutpostCover },
  { ...siegeMeta, status: "live", View: SiegeGame, Cover: SiegeCover },
  { ...auctionMeta, status: "live", View: AuctionGame, Cover: AuctionCover },
  { ...sweetSpotMeta, status: "live", View: SweetSpotGame, Cover: SweetSpotCover },
  { ...snapMeta, status: "live", View: SnapGame, Cover: SnapCover },
  { ...moodMeta, status: "live", View: MoodGame, Cover: MoodCover },
  { ...clapbackMeta, status: "live", View: ClapbackGame, Cover: ClapbackCover },
  { ...orbitMeta, status: "live", View: OrbitGame, Cover: OrbitCover },
  { ...hopperMeta, status: "live", View: HopperGame, Cover: HopperCover },
  { ...angleMeta, status: "live", View: AngleGame, Cover: AngleCover },
  { ...tickMeta, status: "live", View: TickGame, Cover: TickCover },
  { ...tallyMeta, status: "live", View: TallyGame, Cover: TallyCover },
  { ...weighInMeta, status: "live", View: WeighInGame, Cover: WeighInCover },
  { ...oddTileMeta, status: "live", View: OddTileGame, Cover: OddTileCover },
  { ...shiftMeta, status: "live", View: ShiftGame, Cover: ShiftCover },
  { ...elementsMeta, status: "live", View: ElementsGame, Cover: ElementsCover },
  { ...earlierMeta, status: "live", View: EarlierGame, Cover: EarlierCover },
  { ...linkwordMeta, status: "live", View: LinkwordGame, Cover: LinkwordCover },
  { ...spellboundMeta, status: "live", View: SpellboundGame, Cover: SpellboundCover },
  { ...blackoutMeta, status: "live", View: BlackoutGame, Cover: BlackoutCover },
  { ...blocksMeta, status: "live", View: BlocksGame, Cover: BlocksCover },
  { ...digitsMeta, status: "live", View: DigitsGame, Cover: DigitsCover },
  { ...trailMeta, status: "live", View: TrailGame, Cover: TrailCover },
  { ...headcountMeta, status: "live", View: HeadcountGame, Cover: HeadcountCover },
  { ...pinpointMeta, status: "live", View: PinpointGame, Cover: PinpointCover },
  { ...counterweightMeta, status: "live", View: CounterweightGame, Cover: CounterweightCover },
];

/** `daily` comes from the one editable list in src/platform/daily-pool.ts. */
export const CATALOG: readonly CatalogGame[] = ENTRIES.map((g) => (g.status === "live" ? { ...g, daily: DAILY_POOL.includes(g.id) } : g));

/** Games featured on the home page library row, in order. */
export const HOME_PICKS = ["thread", "quartets", "warmer", "crowns", "freehand", "tint", "echo", "stack"] as const;

export const LIVE_GAMES: readonly PlayableGame[] = CATALOG.filter((g): g is PlayableGame => g.status === "live");

export const DAILY_GAMES: readonly PlayableGame[] = LIVE_GAMES.filter((g) => g.daily);

export function gameById(id: string): CatalogGame | undefined {
  return CATALOG.find((g) => g.id === id);
}
