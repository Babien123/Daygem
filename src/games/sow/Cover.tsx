const GEMS = ["#8b7cf6", "#5fc3a8", "#e08fb0", "#f0c866", "#6aa8f0", "#f2efe6"];
/** Card art: a wooden-dark board with gem seeds in the pits and stores. */
export function SowCover() {
  const pits = [3, 5, 0, 2, 6, 1];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="8" y="22" width="144" height="58" rx="18" fill="#1a1d26" stroke="#3b4152" />
      <rect x="14" y="30" width="16" height="42" rx="8" fill="#0b0c10" />
      <rect x="130" y="30" width="16" height="42" rx="8" fill="#0b0c10" />
      {[0, 1].map((row) =>
        pits.map((n, i) => {
          const cx = 42 + i * 16;
          const cy = 40 + row * 22;
          const cnt = row ? n : pits[5 - i]!;
          return (
            <g key={`${row}${i}`}>
              <circle cx={cx} cy={cy} r="7" fill="#0b0c10" />
              {Array.from({ length: Math.min(cnt, 5) }, (_, k) => (
                <circle key={k} cx={cx + Math.cos(k * 2.4) * (k ? 3 : 0)} cy={cy + Math.sin(k * 2.4) * (k ? 3 : 0)} r="1.9" fill={GEMS[(i + k + row) % GEMS.length]} />
              ))}
            </g>
          );
        }),
      )}
      {Array.from({ length: 9 }, (_, k) => (
        <circle key={k} cx={138 + ((k % 2) - 0.5) * 5} cy={36 + k * 4} r="2" fill={GEMS[k % GEMS.length]} />
      ))}
    </svg>
  );
}
