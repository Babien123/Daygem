import { memo } from "react";
import { HUES, type HueId } from "@/components/play/palette";

/** Signs are drawn, not typed: they sit dead centre in any font. */
const SIGNS: Record<string, string> = {
  "+": "M50 29V71M29 50H71",
  "−": "M29 50H71",
  "×": "M35 35L65 65M65 35L35 65",
  "÷": "M28 50H72M50 29v.01M50 71v.01",
  "=": "M30 40H70M30 60H70",
};

/** A glossy ball with a number or a sign on it. It is drawn, so forced dark pages leave it alone. Size it with CSS. */
export const Orb = memo(function Orb({ hue, label, className }: { hue: HueId; label?: string | number; className?: string }) {
  const c = HUES[hue];
  const text = label === undefined ? "" : String(label);
  const sign = SIGNS[text];
  return (
    <svg viewBox="0 0 100 108" className={className} aria-hidden focusable="false" style={{ display: "block", overflow: "visible" }}>
      <defs>
        <radialGradient id={`orb-${hue}`} cx=".38" cy=".24" r=".88">
          <stop offset=".1" stopColor={c.a} />
          <stop offset="1" stopColor={c.b} />
        </radialGradient>
      </defs>
      <circle cx="50" cy="58" r="48" fill={c.mid} />
      <circle cx="50" cy="50" r="48" fill={`url(#orb-${hue})`} />
      <circle cx="50" cy="50" r="46.6" fill="none" stroke={`rgb(${c.tint})`} strokeWidth="2.4" opacity=".75" />
      <path d="M17 66A37 37 0 0 0 83 66 40 34 0 0 1 17 66Z" fill={`rgb(${c.tint})`} opacity=".4" />
      <ellipse cx="33" cy="22" rx="17" ry="8.5" transform="rotate(-33 33 22)" fill="#fff" opacity=".62" />
      {sign ? (
        <>
          <path d={sign} stroke={c.lo} strokeWidth="19" strokeLinecap="round" fill="none" opacity=".55" transform="translate(0 2.5)" />
          <path d={sign} stroke="#fff" strokeWidth="11.5" strokeLinecap="round" fill="none" />
        </>
      ) : (
        text && (
          <text
            x="50"
            y={text.length > 2 ? 62 : text.length > 1 ? 66 : 69}
            fontSize={text.length > 2 ? 35 : text.length > 1 ? 46 : 54}
            textAnchor="middle"
            fill="#fff"
            stroke={c.mid}
            strokeWidth="7.5"
            strokeLinejoin="round"
            paintOrder="stroke"
            style={{ fontFamily: "var(--font-display)", fontWeight: 850, letterSpacing: "-0.04em" }}
          >
            {text}
          </text>
        )
      )}
    </svg>
  );
});
