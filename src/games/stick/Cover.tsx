/** Card art: a faceted gem wheel with pins stuck in it and one on its way. */
export function StickCover() {
  const pins = [200, 260, 320, 20];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <g transform="translate(80 40)">
        {pins.map((a) => (
          <g key={a} transform={`rotate(${a})`}>
            <path d="M18 0 L34 -1.6 L37 0 L34 1.6Z" fill="#f4f1ff" />
            <rect x="34" y="-2.4" width="2" height="4.8" fill="#a497ff" />
          </g>
        ))}
        <polygon points="20,0 14,14 0,20 -14,14 -20,0 -14,-14 0,-20 14,-14" fill="#5fd0b0" />
        <polygon points="20,0 14,14 0,20 0,0" fill="#3c9e84" />
        <polygon points="-20,0 -14,-14 0,-20 0,0" fill="#a6f0da" />
        <polygon points="8,0 0,8 -8,0 0,-8" fill="#d6fff1" opacity="0.7" />
        <path d="M21 -8 l3 3 l-3 4 l-3 -4z" fill="#f3cf6a" />
      </g>
      <g transform="translate(80 92) rotate(-90)">
        <path d="M0 0 L16 -1.6 L19 0 L16 1.6Z" fill="#f4f1ff" />
      </g>
    </svg>
  );
}
