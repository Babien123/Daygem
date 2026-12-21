/** Card art: the orb inside its ring, the crosshair locked on, a faint trail of where it has been. */
export function TetherCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <path d="M20 78 C40 70 44 40 64 44 S88 66 92 52" fill="none" stroke="#8b7cf6" strokeOpacity="0.35" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="1 5" />
      <circle cx="96" cy="46" r="22" fill="#8b7cf6" fillOpacity="0.12" stroke="#a99cf5" strokeWidth="2" />
      <circle cx="96" cy="46" r="8" fill="#a594f9" />
      <circle cx="93" cy="43" r="3" fill="#ffffff" />
      <g stroke="#ececf2" strokeWidth="2" strokeLinecap="round">
        <line x1="102" y1="44" x2="102" y2="60" />
        <line x1="94" y1="52" x2="110" y2="52" />
      </g>
      <path d="M128 20 l10 -6 M132 30 l12 -2" stroke="#ffc24d" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.7" />
    </svg>
  );
}
