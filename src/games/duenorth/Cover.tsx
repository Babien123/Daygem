const PINS: [string, number, number][] = [
  ["#8b7cf6", 41.9, -60],
  ["#6fa8dc", 40.7, 70],
  ["#d9a35b", 35.7, -10],
  ["#e08fb0", -22.9, 30],
];

/** Card art: a globe with four cities on their parallels. No map data, so the card stays tiny. */
export function DueNorthCover() {
  const y = (lat: number) => 100 - Math.sin((lat * Math.PI) / 180) * 80;
  const half = (lat: number) => Math.cos((lat * Math.PI) / 180) * 80;
  return (
    <svg viewBox="0 0 320 200" aria-hidden style={{ width: "100%", height: "100%", background: "#0a0d12" }}>
      <circle cx="160" cy="100" r="80" fill="#16191f" stroke="#2c303a" strokeWidth="2" />
      {[-60, -30, 0, 30, 60].map((lat) => (
        <ellipse key={lat} cx="160" cy={y(lat)} rx={half(lat)} ry={half(lat) * 0.12} fill="none" stroke="#2c303a" strokeWidth="1" />
      ))}
      <ellipse cx="160" cy="100" rx="30" ry="80" fill="none" stroke="#2c303a" strokeWidth="1" />
      {PINS.map(([c, lat, dx]) => (
        <g key={c}>
          <line x1="20" x2="300" y1={y(lat)} y2={y(lat)} stroke={c} strokeWidth="2" strokeDasharray="7 6" opacity="0.8" />
          <circle cx={160 + (dx / 100) * half(lat)} cy={y(lat)} r="7" fill={c} stroke="#fff" strokeWidth="2" />
        </g>
      ))}
    </svg>
  );
}
