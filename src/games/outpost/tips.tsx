import type { Tip } from "@/games/kit/FirstTimeTips";
import { EventIcon, KindIcon } from "./Icons";

const Icons = ({ children }: { children: React.ReactNode }) => <div style={{ display: "flex", gap: 14, alignItems: "center" }}>{children}</div>;

export const OUTPOST_TIPS: Tip[] = [
  { title: "One move a turn", body: "Build one of the three offered buildings, or trade for 2 gold. Then everything you own pays out. Ten turns in all.", art: <Icons><KindIcon kind="farm" size={40} /><KindIcon kind="mine" size={40} /><KindIcon kind="trade" size={40} /></Icons> },
  { title: "Build early, finish big", body: "Farms feed mills, mines pay steadily, banks pay interest on gold you hold, and monuments pay nothing until the end, when they are worth 15 each.", art: <Icons><KindIcon kind="mill" size={40} /><KindIcon kind="bank" size={40} /><KindIcon kind="monument" size={40} /></Icons> },
  { title: "Plan around the weather", body: "Droughts, floods, booms and taxes are on the timeline. Tap a future turn to see what it offers. Turn on hints to see what each building is worth by the end.", art: <Icons><EventIcon kind="drought" size={36} /><EventIcon kind="flood" size={36} /><EventIcon kind="boom" size={36} /><EventIcon kind="tax" size={36} /></Icons> },
];
