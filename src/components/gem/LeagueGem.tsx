import { GEMS } from "@/platform/gem-list";

/** A league's stone, painted bright for coloured backgrounds (scripts/gems/lit-stills.mjs). GemImage is for dark ones. */
export function LeagueGem({ tier, size }: { tier: number; size: number }) {
  const { id } = GEMS[tier]!;
  // eslint-disable-next-line @next/next/no-img-element -- a small static picture
  return <img src={`/gems/${id}-lit${size > 48 ? "" : "-96"}.webp`} width={size} height={size} alt="" decoding="async" draggable={false} data-gem={id} />;
}
