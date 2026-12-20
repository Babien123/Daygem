/** Card art: a tilted labyrinth board with a glassy marble rolling toward hole 2. */
export function TiltCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <g transform="translate(80 52) skewX(-8) translate(-80 -52)">
        <rect x="30" y="10" width="100" height="84" rx="4" fill="#1c1830" stroke="#4b4180" strokeWidth="3" />
        <g stroke="#8f84d8" strokeWidth="3" strokeLinecap="round">
          <line x1="63" y1="10" x2="63" y2="44" />
          <line x1="63" y1="66" x2="97" y2="66" />
          <line x1="97" y1="30" x2="130" y2="30" />
          <line x1="97" y1="66" x2="97" y2="94" />
        </g>
        <circle cx="46" cy="76" r="6.5" fill="#a497ff" />
        <circle cx="114" cy="50" r="13" fill="#5fd0b0" opacity="0.2" />
        <circle cx="114" cy="50" r="7" fill="#05040a" stroke="#5fd0b0" strokeWidth="1.6" />
        <text x="114" y="53.5" textAnchor="middle" fontSize="9" fontWeight="800" fill="#ffffff" fontFamily="system-ui, sans-serif">2</text>
        <circle cx="80" cy="24" r="7" fill="#05040a" stroke="#6b6585" strokeWidth="1" />
        <text x="80" y="27.5" textAnchor="middle" fontSize="8" fontWeight="800" fill="#8a85a0" fontFamily="system-ui, sans-serif">3</text>
        <circle cx="114" cy="80" r="6.5" fill="#05040a" stroke="#ef6b6b" strokeWidth="1" />
        <circle cx="84" cy="52" r="7.5" fill="#000000" opacity="0.4" />
        <circle cx="82" cy="50" r="7.5" fill="#d8d0ff" />
        <circle cx="79.5" cy="47" r="2.4" fill="#ffffff" />
      </g>
    </svg>
  );
}
