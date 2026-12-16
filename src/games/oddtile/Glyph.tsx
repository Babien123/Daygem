import type { Glyph } from "./logic";

export function GlyphIcon({ glyph, color }: { glyph: Glyph; color: string }) {
  const p = { fill: "none", stroke: color, strokeWidth: 2.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (glyph) {
    case "flag":
      return <path {...p} d="M6 21V3.5 M6 4h11l-3 4 3 4H6" />;
    case "key":
      return (
        <>
          <circle {...p} cx="8.5" cy="8.5" r="4.5" />
          <path {...p} d="M11.8 11.8L20 20 M16.5 16.5l2.5-2.5 M14 14l2-2" />
        </>
      );
    case "note":
      return (
        <>
          <path {...p} d="M9 18V5l10-2v12" />
          <circle cx="6.5" cy="18" r="2.7" fill={color} />
          <circle cx="16.5" cy="15" r="2.7" fill={color} />
        </>
      );
    case "bolt":
      return <path d="M13.5 2L4.5 13.5h7L10 22l9.5-12.5h-7z" fill={color} />;
    case "leaf":
      return <path {...p} d="M5 19C5 10 11 5 20 4c0 9-5 15-14 15 M5 19l7-7" />;
    case "boot":
      return <path {...p} d="M7 3v12.5l5 1.5c3 .8 6 1.5 7 4H4V3z" />;
  }
}
