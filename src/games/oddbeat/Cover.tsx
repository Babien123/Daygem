/** Card art: a circular drum loop with one changed hit blinking. */
export function OddBeatCover() {
  const pt = (k: number, r: number) => {
    const a = (k / 16) * Math.PI * 2 - Math.PI / 2;
    return [80 + Math.cos(a) * r, 50 + Math.sin(a) * r] as const;
  };
  const kick = [0, 6, 8];
  const snare = [4, 12];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <circle cx="80" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.08)" />
      {Array.from({ length: 16 }, (_, k) => {
        const [x, y] = pt(k, 36);
        return <circle key={`h${k}`} cx={x} cy={y} r={k % 2 ? 1.3 : 2.6} fill={k % 2 ? "rgba(255,255,255,0.15)" : "#f4b860"} />;
      })}
      {snare.map((k) => {
        const [x, y] = pt(k, 27);
        return <circle key={`s${k}`} cx={x} cy={y} r="4" fill="#5fc8f0" />;
      })}
      {kick.map((k) => {
        const [x, y] = pt(k, 18);
        return <circle key={`k${k}`} cx={x} cy={y} r="4" fill="#ec6fd6" />;
      })}
      <circle cx={pt(11, 18)[0]} cy={pt(11, 18)[1]} r="5" fill="#fff" stroke="#ec6fd6" strokeWidth="2.5" />
      <line x1="80" y1="50" x2={pt(3, 44)[0]} y2={pt(3, 44)[1]} stroke="#fff" strokeOpacity="0.6" strokeWidth="1.5" />
    </svg>
  );
}
