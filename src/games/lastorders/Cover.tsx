import { GuestFigure, ItemIcon } from "./Art";

/** Card art: two guests, one asking for coffee, one with a question mark. */
export function LastOrdersCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <g transform="translate(22 34)"><GuestFigure shape="circle" colour="#5fb2ff" size={50} mood="happy" /></g>
      <g transform="translate(88 36)"><GuestFigure shape="triangle" colour="#ff7a66" size={48} /></g>
      <rect x="40" y="6" width="38" height="30" rx="9" fill="#24222b" />
      <path d="M50 35 l-4 7 9-7z" fill="#24222b" />
      <g transform="translate(46 8)"><ItemIcon item="coffee" size={26} /></g>
      <rect x="106" y="8" width="30" height="28" rx="9" fill="#24222b" />
      <path d="M114 35 l-3 7 8-7z" fill="#24222b" />
      <text x="121" y="29" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="20" fill="#c98bd9">?</text>
    </svg>
  );
}
