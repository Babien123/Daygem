import type { EventKind, Kind } from "./logic";

export const KIND_COLOR: Record<Kind | "trade", string> = {
  farm: "#a9d98c",
  mill: "#f0d77a",
  mine: "#9fc0f2",
  bank: "#b9a7f5",
  monument: "#f2b07a",
  trade: "#d8d4c8",
};

/** Small line icons, drawn on a 24x24 grid. */
export function KindIcon({ kind, size = 24 }: { kind: Kind | "trade"; size?: number }) {
  const c = KIND_COLOR[kind];
  const p = { fill: "none", stroke: c, strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      {kind === "farm" && (
        <>
          <path {...p} d="M12 21V8" />
          <path {...p} d="M12 12c-3 0-4.5-2-4.5-4.5C10.5 7.5 12 9.5 12 12zM12 12c3 0 4.5-2 4.5-4.5C13.5 7.5 12 9.5 12 12zM12 17c-3 0-4.5-2-4.5-4.5C10.5 12.5 12 14.5 12 17zM12 17c3 0 4.5-2 4.5-4.5-3 0-4.5 2-4.5 4.5zM12 7.5c-1.2-1-1.2-3 0-4.5 1.2 1.5 1.2 3.5 0 4.5z" />
        </>
      )}
      {kind === "mill" && (
        <>
          <path {...p} d="M9 21l1.5-9h3L15 21z" />
          <path {...p} d="M12 10L5 5M12 10l7-5M12 10l-5 6M12 10l5 6" />
          <circle cx="12" cy="10" r="1.6" fill={c} />
        </>
      )}
      {kind === "mine" && (
        <>
          <path {...p} d="M4 20l8-8M14 4c3 0 6 2 6 5-2-1.5-4-2-6-2" />
          <path {...p} d="M10 6c2.5-2 6-2.5 10 3" />
          <path fill={c} opacity="0.85" d="M15.5 14l3 1.5-.8 3.2-3.2.8-1.5-3z" />
        </>
      )}
      {kind === "bank" && (
        <>
          <path {...p} d="M3.5 9L12 4l8.5 5zM5 20h14M6.5 11v6.5M10 11v6.5M14 11v6.5M17.5 11v6.5" />
        </>
      )}
      {kind === "monument" && (
        <>
          <path {...p} d="M10 20l.8-13L12 4l1.2 3 .8 13zM6.5 20.5h11" />
          <path fill={c} opacity="0.5" d="M10.8 7h2.4l.8 13h-4z" />
        </>
      )}
      {kind === "trade" && (
        <>
          <path {...p} d="M4 9h13l-3-3M20 15H7l3 3" />
        </>
      )}
    </svg>
  );
}

export function EventIcon({ kind, size = 16 }: { kind: EventKind; size?: number }) {
  const p = { fill: "none", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      {kind === "drought" && (
        <>
          <circle cx="12" cy="12" r="4.5" {...p} stroke="#f2b07a" />
          <path {...p} stroke="#f2b07a" d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" />
        </>
      )}
      {kind === "flood" && <path {...p} stroke="#9fc0f2" d="M3 9c3-2 6 2 9 0s6-2 9 0M3 14c3-2 6 2 9 0s6-2 9 0M3 19c3-2 6 2 9 0s6-2 9 0" />}
      {kind === "boom" && <path {...p} stroke="#f0c866" fill="#f0c866" fillOpacity="0.25" d="M12 2.5l2.6 6 6.4.6-4.9 4.2 1.5 6.3L12 16.3l-5.6 3.3 1.5-6.3L3 9.1l6.4-.6z" />}
      {kind === "tax" && (
        <>
          <path {...p} stroke="#e5675f" d="M6 4h12M8 4v3a4 4 0 008 0V4M12 11v9M8 20h8" />
        </>
      )}
    </svg>
  );
}
