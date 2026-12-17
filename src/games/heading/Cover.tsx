/** Card art: a compass face with the needle aimed north-east and the true heading beside it. */
export function HeadingCover() {
  const t = (b: number, l: number) => [100 + Math.sin((b * Math.PI) / 180) * l, 100 - Math.cos((b * Math.PI) / 180) * l] as const;
  const needle = (b: number, fill: string) => {
    const [x, y] = t(b, 64);
    const [lx, ly] = t(b + 90, 6);
    const [rx, ry] = t(b - 90, 6);
    return <polygon points={`${x},${y} ${lx},${ly} ${rx},${ry}`} fill={fill} />;
  };
  return (
    <svg viewBox="0 0 200 200" aria-hidden style={{ width: "100%", height: "100%", background: "#0a0d12" }}>
      <circle cx="100" cy="100" r="84" fill="#16191f" stroke="#2c303a" strokeWidth="2" />
      {Array.from({ length: 24 }, (_, k) => {
        const [x0, y0] = t(k * 15, k % 6 === 0 ? 70 : 76);
        const [x1, y1] = t(k * 15, 82);
        return <line key={k} x1={x0} y1={y0} x2={x1} y2={y1} stroke={k % 6 === 0 ? "#9aa1b2" : "#4a4f5c"} strokeWidth="2" strokeLinecap="round" />;
      })}
      <text x="100" y="44" textAnchor="middle" fill="#e5675f" fontSize="16" fontWeight="700" fontFamily="sans-serif">N</text>
      {needle(58, "#4fbf8b")}
      {needle(44, "#8b7cf6")}
      <circle cx="100" cy="100" r="7" fill="#e9eef8" />
    </svg>
  );
}
