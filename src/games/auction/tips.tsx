import type { Tip } from "@/games/kit/FirstTimeTips";
import { ColIcon } from "./Icons";

export const AUCTION_TIPS: Tip[] = [
  { title: "Sealed bids", body: "Everyone bids in secret at the same time. The highest bid wins the lot and pays it. Ties go to whoever has more coins left.", art: <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 44, color: "#f0c866" }}>12</span> },
  { title: "Collect sets of three", body: "Three maps, three clocks or three vases make a set worth 12 extra points. The card tells you when a lot completes your set.", art: <div style={{ display: "flex", gap: 16 }}><ColIcon col="maps" size={40} /><ColIcon col="clocks" size={40} /><ColIcon col="vases" size={40} /></div> },
  { title: "Read your rivals", body: "One goes big on valuable lots, one saves for the end, one wants a single collection. Coins left at the end are worth nothing, so don't sit on them.", art: <div style={{ display: "flex", gap: 10, fontWeight: 700, color: "var(--text-2)" }}>Magpie · Miser · Curator</div> },
];
