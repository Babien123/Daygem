/** Card art: a row of face-down tiles, one lifted mid-swap with the gem showing. */
export function SleightCover() {
  const tiles = [0, 1, 2, 3, 4];
  return (
    <svg viewBox="0 0 200 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <path d="M62 30 Q92 8 122 30" fill="none" stroke="#a597ff" strokeWidth="1" strokeDasharray="2 3" opacity="0.7" />
      {tiles.map((i) => {
        const x = 22 + i * 32;
        const lifted = i === 1;
        return (
          <g key={i} transform={`translate(${x} ${lifted ? 30 : 38})`}>
            <rect width="26" height="34" rx="4" fill={lifted ? "#1c1c22" : "#1a1a20"} stroke={lifted ? "#8b7cf6" : "rgba(255,255,255,0.14)"} />
            {lifted ? (
              <g transform="translate(13 17) scale(0.5) translate(-20 -20)">
                <path d="M20 8 L31 17 L20 33 L9 17 Z" fill="#8b7cf6" />
                <path d="M20 8 L31 17 L20 19 Z" fill="#b8adff" />
                <path d="M9 17 L20 19 L20 33 Z" fill="#6f60e0" />
              </g>
            ) : (
              <rect x="10" y="14" width="6" height="6" transform="rotate(45 13 17)" fill="none" stroke="rgba(255,255,255,0.16)" />
            )}
          </g>
        );
      })}
    </svg>
  );
}
