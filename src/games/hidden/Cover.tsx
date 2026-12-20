/** Card art: a line of words with a hidden word (CARROT) lit up across the gap. */
export function HiddenCover() {
  const words = ["SCAR", "ROTS"];
  const w = 13;
  const x0 = 80 - ((words[0]!.length + words[1]!.length) * w + 10) / 2;
  const xs: { ch: string; x: number; hit: boolean }[] = [];
  let x = x0;
  let i = 0;
  for (const [wi, word] of words.entries()) {
    for (const ch of word) {
      xs.push({ ch, x, hit: i >= 1 && i < 7 });
      x += w;
      i++;
    }
    if (wi === 0) x += 10;
  }
  const hits = xs.filter((l) => l.hit);
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="44" y="18" width="72" height="16" rx="8" fill="#a8cf6e" fillOpacity="0.1" stroke="#a8cf6e" strokeOpacity="0.4" />
      <text x="80" y="29.5" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="8" letterSpacing="1.4" fill="#a8cf6e">
        HIDDEN FOOD
      </text>
      <rect x={hits[0]!.x - 1} y="44" width={hits[hits.length - 1]!.x - hits[0]!.x + w + 2} height="24" rx="6" fill="#2f7a54" stroke="#5bd99a" strokeOpacity="0.8" />
      {xs.map((l, k) => (
        <text key={k} x={l.x + w / 2} y="61" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="15" fill={l.hit ? "#f3fbe6" : "#8d8a99"}>
          {l.ch}
        </text>
      ))}
      <line x1="30" y1="80" x2="130" y2="80" stroke="#f2f0ea" strokeOpacity="0.08" strokeWidth="1.2" />
    </svg>
  );
}
