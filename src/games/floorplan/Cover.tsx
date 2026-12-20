import { ObjectArt } from "./Art";

/** Card art: a small floor plan with a key in one room and the walking light in another. */
export function FloorplanCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="18" y="12" width="124" height="78" rx="6" fill="#2c2a36" />
      <rect x="21" y="15" width="50" height="38" rx="2" fill="#16151c" />
      <rect x="74" y="15" width="65" height="30" rx="2" fill="#2e2638" />
      <rect x="21" y="56" width="36" height="31" rx="2" fill="#16151c" />
      <rect x="60" y="56" width="40" height="31" rx="2" fill="#16151c" />
      <rect x="74" y="48" width="65" height="5" fill="#2c2a36" />
      <rect x="103" y="48" width="36" height="39" rx="2" fill="#16151c" />
      <rect x="69" y="26" width="7" height="10" fill="#16151c" />
      <rect x="34" y="51" width="10" height="7" fill="#16151c" />
      <rect x="55" y="66" width="7" height="10" fill="#16151c" />
      <rect x="98" y="62" width="7" height="10" fill="#16151c" />
      <rect x="114" y="43" width="10" height="7" fill="#2e2638" />
      <g transform="translate(32 22) scale(0.26)"><ObjectArt id="key" /></g>
      <g transform="translate(111 56) scale(0.24)"><ObjectArt id="mug" /></g>
      <circle cx="104" cy="30" r="9" fill="#c98bd9" opacity="0.2" />
      <circle cx="104" cy="30" r="4" fill="#e6c2ef" />
      <path d="M68 71 q6 -6 12 0" fill="none" stroke="#c98bd9" strokeWidth="1.6" strokeDasharray="2 3" strokeLinecap="round" />
      <circle cx="80" cy="72" r="8" fill="#24222b" stroke="#c98bd9" strokeWidth="1.4" />
      <text x="80" y="76" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="11" fill="#c98bd9">?</text>
    </svg>
  );
}
