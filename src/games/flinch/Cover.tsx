/** Card art: a green panel mid-reaction, with a fast time. */
export function FlinchCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <defs>
        <radialGradient id="flinch-g" cx="50%" cy="40%" r="70%">
          <stop offset="0%" stopColor="#5bd99a" />
          <stop offset="100%" stopColor="#3fbf7f" />
        </radialGradient>
      </defs>
      <rect x="22" y="16" width="56" height="68" rx="9" fill="#d9534a" opacity="0.85" />
      <rect x="84" y="16" width="56" height="68" rx="9" fill="url(#flinch-g)" />
      <text x="112" y="55" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="17" fill="#04140b">
        212
      </text>
      <text x="112" y="68" textAnchor="middle" fontFamily="ui-monospace, monospace" fontSize="7" fill="#04140b" opacity="0.7">
        ms
      </text>
    </svg>
  );
}
