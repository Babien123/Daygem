/** Card art: two lanes around a glowing core, a light, a block and sparks. */
export function OrbitCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <defs>
        <radialGradient id="orbCore">
          <stop offset="0" stopColor="#fff0fa" />
          <stop offset="0.4" stopColor="#e08fb0" stopOpacity="0.6" />
          <stop offset="1" stopColor="#e08fb0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="80" cy="50" r="14" fill="url(#orbCore)" />
      <circle cx="80" cy="50" r="24" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="4" />
      <circle cx="80" cy="50" r="38" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="4" />
      <circle cx="80" cy="12" r="3.4" fill="#fff" />
      <circle cx="80" cy="12" r="7" fill="#fff" opacity="0.2" />
      <rect x="110" y="20" width="9" height="7" rx="1.5" fill="#e5675f" transform="rotate(45 114 24)" />
      <circle cx="104" cy="31" r="2" fill="#f0d77a" />
      <circle cx="117" cy="58" r="2" fill="#f0d77a" />
      <rect x="99" y="69" width="9" height="7" rx="1.5" fill="#e5675f" transform="rotate(130 103 72)" />
    </svg>
  );
}
