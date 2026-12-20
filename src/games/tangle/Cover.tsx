/** Card art: four tangled threads, one glowing gold from its start. */
export function TangleCover() {
  const threads = [
    "M50 14 C50 34 110 30 110 50 C110 70 70 66 70 86",
    "M70 14 C70 34 50 30 50 50 C50 70 110 66 110 86",
    "M90 14 C90 34 70 30 70 50 C70 70 90 66 90 86",
    "M110 14 C110 34 90 30 90 50 C90 70 50 66 50 86",
  ];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {threads.map((d, i) => (
        <g key={i}>
          <path d={d} fill="none" stroke="#0d0d12" strokeWidth="6" strokeLinecap="round" />
          <path d={d} fill="none" stroke={i === 1 ? "#ffd36e" : "#bdb3f5"} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      ))}
      <circle cx="70" cy="12" r="4.5" fill="#ffd36e" />
      {[50, 90, 110].map((x) => (
        <circle key={x} cx={x} cy="12" r="2.2" fill="#6d6888" />
      ))}
    </svg>
  );
}
