/** Card art: 84 splitting into a factor tree of primes. */
export function FactorCover() {
  const t = (x: number, y: number, v: string, fill: string, size = 13) => (
    <text x={x} y={y} textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize={size} fill={fill}>
      {v}
    </text>
  );
  const line = (x1: number, y1: number, x2: number, y2: number) => <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#55525e" strokeWidth="1.6" strokeLinecap="round" />;
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {line(80, 26, 56, 44)}
      {line(80, 26, 104, 44)}
      {line(104, 54, 88, 70)}
      {line(104, 54, 120, 70)}
      {t(80, 22, "84", "#f2f0ea", 17)}
      <circle cx="54" cy="51" r="10" fill="rgba(240,200,102,0.16)" stroke="#f0c866" strokeWidth="1.5" />
      {t(54, 56, "4", "#f2f0ea")}
      {t(104, 56, "21", "#f2f0ea")}
      <circle cx="86" cy="80" r="10" fill="rgba(240,200,102,0.16)" stroke="#f0c866" strokeWidth="1.5" />
      <circle cx="122" cy="80" r="10" fill="rgba(240,200,102,0.16)" stroke="#f0c866" strokeWidth="1.5" />
      {t(86, 85, "3", "#f0c866")}
      {t(122, 85, "7", "#f0c866")}
      {t(30, 86, "2×2", "#f0c866", 12)}
      {line(48, 60, 36, 72)}
    </svg>
  );
}
