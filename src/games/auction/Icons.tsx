import { type Col, COLLECTION } from "./logic";

export function ColIcon({ col, size = 22 }: { col: Col; size?: number }) {
  const c = COLLECTION[col].color;
  const p = { fill: "none", stroke: c, strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      {col === "maps" && <path {...p} d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14" />}
      {col === "clocks" && (
        <>
          <circle {...p} cx="12" cy="13" r="8" />
          <path {...p} d="M12 9v4l3 2M10 3h4" />
        </>
      )}
      {col === "vases" && <path {...p} d="M9 3h6M10 3c0 3-5 5-5 10a7 7 0 0014 0c0-5-5-7-5-10M7 14h10" />}
    </svg>
  );
}
