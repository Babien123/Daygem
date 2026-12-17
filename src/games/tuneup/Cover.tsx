/** Card art: a tuning dial with two sound waves almost in step. */
export function TuneUpCover() {
  const wave = (phase: number, amp: number) => {
    let d = "";
    for (let x = 0; x <= 160; x += 4) d += `${x === 0 ? "M" : "L"}${x} ${50 + amp * Math.sin(x / 9 + phase)}`;
    return d;
  };
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <path d={wave(0, 14)} fill="none" stroke="#ec6fd6" strokeOpacity="0.8" strokeWidth="2" />
      <path d={wave(0.6, 14)} fill="none" stroke="#a3a3ad" strokeOpacity="0.45" strokeWidth="2" />
      <circle cx="80" cy="50" r="24" fill="#2a2730" stroke="#3b3742" strokeWidth="4" />
      <circle cx="80" cy="50" r="17" fill="#23212a" />
      <rect x="78" y="34" width="4" height="10" rx="2" fill="#ec6fd6" transform="rotate(28 80 50)" />
    </svg>
  );
}
