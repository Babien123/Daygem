import type { Glyph } from "./logic";

/** The symbols, in a 24 x 24 box. All of them look different in a mirror. `vein` is the colour of the line on the leaf. */
export function GlyphIcon({ glyph, color, vein = "none" }: { glyph: Glyph; color: string; vein?: string }) {
  const line = { fill: "none", stroke: color, strokeWidth: 2.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const solid = { fill: color, stroke: color, strokeWidth: 1.6, strokeLinejoin: "round" as const };
  switch (glyph) {
    case "flag":
      return (
        <>
          <path {...line} d="M6 21.2V3.4" />
          <path {...solid} d="M6 4h11.6l-3.2 4.1 3.2 4.1H6z" />
        </>
      );
    case "key":
      return (
        <>
          <circle {...line} cx="8.3" cy="8.3" r="4.6" />
          <path {...line} d="M11.8 11.8L20.4 20.4 M16.7 16.7l2.7-2.7 M13.7 13.7l2.2-2.2" />
        </>
      );
    case "note":
      return (
        <>
          <path {...line} d="M9 18V5.4l10-2.2V15" />
          <circle cx="6.4" cy="18" r="3.4" fill={color} />
          <circle cx="16.4" cy="15.2" r="3.4" fill={color} />
        </>
      );
    case "bolt":
      return <path {...solid} d="M13.5 2.6L4.9 13.4h7L10.2 21.4l8.9-11.8h-7z" />;
    case "leaf":
      return (
        <>
          <path {...solid} d="M5.4 18.6C5.4 10 11 5.2 19.6 4.4c0 8.6-5 14.2-13.4 14.2z" />
          <path d="M3.6 20.6L14 10.2" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M8.4 15.8L15 9.2" fill="none" stroke={vein} strokeWidth="1.5" strokeLinecap="round" />
        </>
      );
    case "boot":
      return <path {...solid} d="M7.2 3.4v12.1l5 1.5c3 .8 5.8 1.4 6.8 3.7H4.6V3.4z" />;
  }
}
