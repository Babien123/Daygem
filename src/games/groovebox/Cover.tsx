/** Card art: a step-sequencer grid, three drum rows with a playhead sweeping across. */
export function GrooveboxCover() {
  const rows = [
    { c: "#f4b860", on: [0, 2, 4, 6, 7], y: 24 },
    { c: "#5fc8f0", on: [2, 6], y: 48 },
    { c: "#ec6fd6", on: [0, 5], y: 72 },
  ];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="64" y="10" width="15" height="76" rx="4" fill="rgba(255,255,255,0.10)" />
      {rows.map((r) =>
        Array.from({ length: 8 }, (_, k) => (
          <rect
            key={`${r.y}-${k}`}
            x={18 + k * 16 + (k >= 2 ? 2 : 0) + (k >= 4 ? 2 : 0) + (k >= 6 ? 2 : 0)}
            y={r.y - 8}
            width="12"
            height="16"
            rx="3"
            fill={r.on.includes(k) ? r.c : k % 2 === 0 ? "rgba(255,255,255,0.09)" : "rgba(255,255,255,0.05)"}
          />
        )),
      )}
      <rect x="68" y="64" width="12" height="16" rx="3" fill="none" stroke="#ec6fd6" strokeWidth="1.5" strokeDasharray="2.5 2" />
    </svg>
  );
}
