import type { Tip } from "@/games/kit/FirstTimeTips";
import { TowerGlyph } from "./Glyph";

const T = ({ kinds }: { kinds: ("arrow" | "cannon" | "frost")[] }) => (
  <svg viewBox={`-0.6 -0.6 ${kinds.length * 1.4} 1.2`} width={kinds.length * 64} height="56">
    {kinds.map((k, i) => (
      <g key={k} transform={`translate(${i * 1.4} 0)`}>
        <TowerGlyph kind={k} />
      </g>
    ))}
  </svg>
);

export const SIEGE_TIPS: Tip[] = [
  { title: "One move before each wave", body: "Tap a square beside the road to build a tower, or tap a tower you own to upgrade it. Then send the wave and watch.", art: <T kinds={["arrow"]} /> },
  { title: "Three kinds of tower", body: "Archers shoot fast and far. Cannons are slow but hit a whole group. Frost slows everything near it, which gives the others more time.", art: <T kinds={["arrow", "cannon", "frost"]} /> },
  { title: "Find the bends", body: "A tower where the road passes twice gets two chances at every foe. Waves grow fast, so upgrades matter late. Each foe that reaches the keep costs a life.", art: <T kinds={["cannon", "frost"]} /> },
];
