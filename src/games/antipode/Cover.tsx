/** Card art: a globe with a line straight through it, city on top, antipode below. */
export function AntipodeCover() {
  return (
    <svg viewBox="0 0 320 200" aria-hidden style={{ width: "100%", height: "100%", background: "#0a0d12" }} preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="ap-g" cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor="#24303f" />
          <stop offset="1" stopColor="#11161e" />
        </radialGradient>
      </defs>
      <circle cx="160" cy="100" r="74" fill="url(#ap-g)" stroke="#2d3746" />
      <ellipse cx="160" cy="100" rx="74" ry="22" fill="none" stroke="#6fa8dc" strokeOpacity="0.5" strokeDasharray="4 4" />
      <ellipse cx="160" cy="100" rx="30" ry="74" fill="none" stroke="#ffffff" strokeOpacity="0.08" />
      <ellipse cx="160" cy="100" rx="58" ry="74" fill="none" stroke="#ffffff" strokeOpacity="0.06" />
      <path d="M128 48 L192 152" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="2" strokeDasharray="3 5" strokeLinecap="round" />
      <circle cx="128" cy="48" r="7" fill="#6fa8dc" stroke="#0a0d12" strokeWidth="2.5" />
      <circle cx="192" cy="152" r="7" fill="#8b7cf6" stroke="#0a0d12" strokeWidth="2.5" />
      <circle cx="192" cy="152" r="14" fill="none" stroke="#8b7cf6" strokeOpacity="0.5" />
    </svg>
  );
}
