/** Card art: a runner mid-jump over a saw, rising ground and coins. */
export function HopperCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <defs>
        <linearGradient id="hpSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a1838" /><stop offset="1" stopColor="#0d0b12" /></linearGradient>
      </defs>
      <rect width="160" height="100" fill="url(#hpSky)" />
      <path d="M0 70 Q30 52 60 64 T120 56 T160 60 V100 H0Z" fill="#e08fb0" opacity="0.08" />
      <rect x="0" y="76" width="56" height="24" fill="#24212c" />
      <rect x="0" y="76" width="56" height="1.6" fill="#e08fb0" />
      <rect x="78" y="66" width="82" height="34" fill="#24212c" />
      <rect x="78" y="66" width="82" height="1.6" fill="#e08fb0" />
      <g transform="translate(112 58)">
        <circle r="7" fill="#c9ccd6" />
        {Array.from({ length: 8 }, (_, k) => (
          <path key={k} d="M0 -9 L2 -6 L-2 -6Z" fill="#c9ccd6" transform={`rotate(${k * 45})`} />
        ))}
        <circle r="2" fill="#2a2833" />
      </g>
      <rect x="58" y="34" width="11" height="11" rx="2.6" fill="#fff4fa" transform="rotate(20 63 40)" />
      <rect x="66" y="37" width="2" height="2" fill="#1a1a20" transform="rotate(20 63 40)" />
      <path d="M34 66 Q46 30 60 38" fill="none" stroke="#fff" strokeOpacity="0.25" strokeDasharray="2 3" />
      {[90, 99, 108].map((x, k) => (
        <circle key={x} cx={x} cy={40 - k * 3} r="2.8" fill="#f0d77a" />
      ))}
      <path d="M136 36 l5 -6 l5 6 l-5 7z" fill="#a497ff" />
    </svg>
  );
}
