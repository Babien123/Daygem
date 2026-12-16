import type { TowerKind } from "./logic";

export const TOWER_COLOR: Record<TowerKind, string> = { arrow: "#f0d77a", cannon: "#f2a07a", frost: "#9fd8f2" };

export function TowerGlyph({ kind }: { kind: TowerKind }) {
  const c = TOWER_COLOR[kind];
  return (
    <g>
      <circle r="0.36" fill="#23262e" stroke={c} strokeWidth="0.05" />
      {kind === "arrow" && <path d="M-0.18 0.16 L0.16 -0.18 M0.16 -0.18 h-0.14 M0.16 -0.18 v0.14 M-0.18 0.16 l-0.06 -0.02 M-0.18 0.16 l0.02 0.06" stroke={c} strokeWidth="0.06" strokeLinecap="round" fill="none" />}
      {kind === "cannon" && (
        <>
          <circle r="0.16" fill={c} />
          <circle r="0.06" cx="-0.05" cy="-0.05" fill="#fff" opacity="0.5" />
        </>
      )}
      {kind === "frost" && <path d="M0 -0.22 V0.22 M-0.19 -0.11 L0.19 0.11 M-0.19 0.11 L0.19 -0.11" stroke={c} strokeWidth="0.06" strokeLinecap="round" />}
    </g>
  );
}
