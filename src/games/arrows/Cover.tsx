/** Card art: five arrows, the middle one pointing against its neighbours. */
export function ArrowsCover() {
  const arrow = (x: number, left: boolean, fill: string) => (
    <path
      key={x}
      transform={`translate(${x} 38) scale(0.38)${left ? " translate(64 0) scale(-1 1)" : ""}`}
      d="M8 26 H34 V12 L58 32 L34 52 V38 H8 Z"
      fill={fill}
    />
  );
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {[22, 46, 70, 94, 118].map((x, k) => arrow(x, k !== 2, k === 2 ? "#ff7a5c" : "#d8d8de"))}
      <rect x="73" y="70" width="14" height="3" rx="1.5" fill="#e07a6a" opacity="0.7" />
    </svg>
  );
}
