/** The sky round the disc, on a computer: stars and other planets. In units of the disc's own square, 100 x 100, and nothing is cut at its edge. */
const STARS = Array.from({ length: 150 }, (_, i) => ({ x: Math.round((((i * 137.1 + 40) % 420) - 160) * 10) / 10, y: Math.round(((i * 61.7 + 7) % 100) * 10) / 10, r: 0.16 + ((i * 7) % 5) * 0.08 }));
const GLINTS = [[-36, 12, 2], [-12, 92, 1.5], [-62, 48, 1.4], [121, 52, 1.7], [160, 84, 2], [108, 9, 1.4], [161, 40, 1.5], [-30, 40, 1.2]] as const;
const glint = (x: number, y: number, r: number) => `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`;

export function Space({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden>
      <defs>
        {/* Shade over flat colors: phones that force dark pages repaint light gradients. */}
        <radialGradient id="orbit-shade" cx="0.32" cy="0.28" r="0.85">
          <stop offset="0.35" stopColor="#3a1fb8" stopOpacity="0" />
          <stop offset="1" stopColor="#3a1fb8" stopOpacity="0.75" />
        </radialGradient>
        <clipPath id="orbit-giant">
          <circle cx="-39" cy="70" r="20" />
        </clipPath>
        <clipPath id="orbit-gold">
          <circle cx="134" cy="25" r="11" />
        </clipPath>
      </defs>
      {STARS.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={p.r} fill="#ffffff" opacity={0.45 + (i % 4) * 0.16} />
      ))}
      <path d={GLINTS.map(([x, y, r]) => glint(x, y, r)).join("")} fill="#ffffff" />
      {/* A comet. */}
      <path d="M113 90L148 74.5L114.6 92.6A1.7 1.7 0 0 1 113 90Z" fill="#ffd9f2" opacity="0.55" />
      <circle cx="114" cy="91.2" r="1.9" fill="#ffffff" />

      {/* The giant with its ring: the far half behind it, the near half in front. */}
      <g transform="translate(-39 70) rotate(-17)">
        <path d="M-34 0A34 8.4 0 0 1 34 0" fill="none" stroke="#ffb4dc" strokeWidth="4.2" />
        <path d="M-29 0A29 6.4 0 0 1 29 0" fill="none" stroke="#ff7cc0" strokeWidth="2.4" />
      </g>
      <g clipPath="url(#orbit-giant)">
        <rect x="-61" y="48" width="44" height="44" fill="#34b4f0" />
        <g transform="translate(-39 70) rotate(-17)">
          <rect x="-24" y="-16" width="48" height="4.4" fill="#7fdcff" />
          <rect x="-24" y="-9" width="48" height="3" fill="#c8f3ff" />
          <rect x="-24" y="-1" width="48" height="6" fill="#1c8fdc" />
          <rect x="-24" y="9" width="48" height="3.6" fill="#6bd0ff" />
        </g>
        <circle cx="-39" cy="70" r="20" fill="url(#orbit-shade)" />
      </g>
      <g transform="translate(-39 70) rotate(-17)">
        <path d="M-34 0A34 8.4 0 0 0 34 0" fill="none" stroke="#ffc9e6" strokeWidth="4.2" />
        <path d="M-29 0A29 6.4 0 0 0 29 0" fill="none" stroke="#ff8fca" strokeWidth="2.4" />
      </g>

      <circle cx="134" cy="25" r="19" fill="#ffb84a" opacity="0.16" />
      <circle cx="134" cy="25" r="15" fill="#ffb84a" opacity="0.22" />
      <g clipPath="url(#orbit-gold)">
        <rect x="122" y="13" width="25" height="25" fill="#ffc848" />
        <circle cx="129.4" cy="21.4" r="2.6" fill="#f09a1e" />
        <circle cx="138.6" cy="28.6" r="3.5" fill="#f09a1e" />
        <circle cx="131.2" cy="32" r="1.6" fill="#f09a1e" />
        <circle cx="139" cy="18.2" r="1.4" fill="#f09a1e" />
        <circle cx="134" cy="25" r="11" fill="url(#orbit-shade)" opacity="0.6" />
      </g>
      {[[109, 74, 5.6, "#2fd39a", "#8bf0c8"], [-14, 19, 5, "#ff6f61", "#ffb3a0"], [-53, 27, 6.6, "#b06cff", "#dcbcff"], [156, 63, 7, "#ff7cc0", "#ffc9e6"]].map(([x, y, r, color, light]) => (
        <g key={String(x)}>
          <circle cx={x} cy={y} r={r} fill={String(color)} />
          <ellipse cx={Number(x) - Number(r) * 0.3} cy={Number(y) - Number(r) * 0.36} rx={Number(r) * 0.4} ry={Number(r) * 0.26} fill={String(light)} transform={`rotate(-34 ${Number(x) - Number(r) * 0.3} ${Number(y) - Number(r) * 0.36})`} />
          <circle cx={x} cy={y} r={r} fill="url(#orbit-shade)" />
        </g>
      ))}
    </svg>
  );
}
