import type { HueId } from "@/components/play/palette";

/** Instrument names, colours and 24×24 icons shared by the Sound & Rhythm games (Dropout, Groovebox). */
export type Layer = "kick" | "snare" | "clap" | "hats" | "bass" | "keys" | "pad" | "lead" | "bell";

export const LAYER_NAME: Record<Layer, string> = {
  kick: "Kick",
  snare: "Snare",
  clap: "Clap",
  hats: "Hi-hats",
  bass: "Bass",
  keys: "Keys",
  pad: "Pad",
  lead: "Lead",
  bell: "Bell",
};

/** Every instrument has its own hue, far enough apart to tell nine of them from each other. */
export const LAYER_HUE: Record<Layer, HueId> = {
  kick: "pink",
  snare: "ice",
  clap: "teal",
  hats: "gold",
  bass: "violet",
  keys: "ember",
  pad: "blue",
  lead: "lime",
  bell: "green",
};

/** Drawn in the colour of the text around it. */
export function LayerIcon({ layer, size = 24 }: { layer: Layer; size?: number | string }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden>
      {layer === "kick" && (
        <>
          <circle cx="12" cy="12" r="8.5" {...p} />
          <circle cx="12" cy="12" r="3.5" {...p} fill="currentColor" />
        </>
      )}
      {layer === "snare" && (
        <>
          <ellipse cx="12" cy="8" rx="8" ry="2.6" {...p} />
          <path d="M4 8v8c0 1.4 3.6 2.6 8 2.6s8-1.2 8-2.6V8" {...p} />
          <path d="M7 10.5l2 6M12 10.8v7M17 10.5l-2 6" {...p} strokeWidth={1.5} />
        </>
      )}
      {layer === "clap" && (
        <>
          <path d="M9 20l-4-6c-.8-1.3 1-2.5 2-1.2L9 15V6c0-1.3 2-1.3 2 0v6" {...p} />
          <path d="M11 12V4.5c0-1.3 2-1.3 2 0V12M13 12V6c0-1.3 2-1.3 2 0v8c0 3-1.5 6-5 6" {...p} />
          <path d="M18 4l1.5-1.5M19.5 7.5H21M17 2V.8" {...p} strokeWidth={1.7} />
        </>
      )}
      {layer === "hats" && (
        <>
          <path d="M3 9.5c3-2.4 15-2.4 18 0M3 9.5c3 1 15 1 18 0" {...p} />
          <path d="M3 14c3-2.4 15-2.4 18 0M3 14c3 1 15 1 18 0" {...p} />
          <path d="M12 6v15" {...p} />
        </>
      )}
      {layer === "bass" && <path d="M2 12c2.5-7 5.5-7 8 0s5.5 7 8 0c1-2.8 2.4-4 4-4" {...p} strokeWidth={3} />}
      {layer === "keys" && (
        <>
          <rect x="3" y="5" width="18" height="14" rx="2" {...p} />
          <path d="M7.5 5v14M12 5v14M16.5 5v14" {...p} strokeWidth={1.4} />
          <path d="M6.3 5h2.4v8H6.3zM10.8 5h2.4v8h-2.4zM15.3 5h2.4v8h-2.4z" fill="currentColor" stroke="none" />
        </>
      )}
      {layer === "pad" && <path d="M6 18a4 4 0 0 1-.6-8 6 6 0 0 1 11.5-1.8A4.8 4.8 0 0 1 17.5 18z" {...p} fill="currentColor" fillOpacity="0.4" />}
      {layer === "lead" && <path d="M2 16l4-8 4 8 4-8 4 8 4-8" {...p} />}
      {layer === "bell" && (
        <>
          <path d="M6 17c1-2 1-4 1-7a5 5 0 0 1 10 0c0 3 0 5 1 7z" {...p} />
          <path d="M4.5 17h15M10 20a2 2 0 0 0 4 0" {...p} />
        </>
      )}
    </svg>
  );
}
