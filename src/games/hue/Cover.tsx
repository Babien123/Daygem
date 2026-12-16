/** Card art: target and guess swatches side by side with a match score. */
export function HueCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <defs>
        <clipPath id="hue-c"><rect x="26" y="18" width="108" height="64" rx="10" /></clipPath>
      </defs>
      <g clipPath="url(#hue-c)">
        <rect x="26" y="18" width="54" height="64" fill="#e0713c" />
        <rect x="80" y="18" width="54" height="64" fill="#d8783f" />
      </g>
      <rect x="56" y="40" width="48" height="20" rx="6" fill="rgba(12,12,16,0.8)" />
      <text x="80" y="54" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="11" fill="#5bd99a">96.4%</text>
    </svg>
  );
}
