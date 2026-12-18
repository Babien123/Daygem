import type { Tip } from "@/games/kit/FirstTimeTips";

function Row({ top, bottom, mark, arrow }: { top: string; bottom: string; mark?: number; arrow?: boolean }) {
  const cell = (x: number, y: number, n: string, hi?: boolean, k = 0) => (
    <g key={`${x}${y}${k}`}>
      <ellipse cx={x} cy={y} rx="14" ry="12" fill="#0e1015" stroke={hi ? "#9be3b4" : "#2b303d"} strokeWidth={hi ? 2 : 1} />
      <text x={x} y={y + 4} textAnchor="middle" fontSize="11" fill="#f2efe6" fontWeight="700">{n}</text>
    </g>
  );
  return (
    <svg viewBox="0 0 220 84" width="220" height="84">
      <rect x="1" y="1" width="218" height="82" rx="14" fill="#1a1d26" stroke="#3b4152" />
      <rect x="8" y="12" width="22" height="60" rx="10" fill="#0e1015" />
      <rect x="190" y="12" width="22" height="60" rx="10" fill="#0e1015" stroke={mark === 6 ? "#9be3b4" : "none"} strokeWidth="2" />
      {[...top].map((n, i) => cell(48 + i * 30, 26, n, false, i))}
      {[...bottom].map((n, i) => cell(48 + i * 30, 58, n, mark === i, i + 10))}
      {arrow && <path d="M48 74 H 176" stroke="#9be3b4" strokeOpacity="0.5" strokeDasharray="3 3" />}
    </svg>
  );
}

export const SOW_TIPS: Tip[] = [
  { title: "Scoop and sow", body: "Tap one of your pits. Its seeds go one per pit to the right, into your store, then round the top. The computer's store is skipped.", art: <Row top="444444" bottom="440555" arrow /> },
  { title: "End in your store: go again", body: "Count the seeds. A pit with exactly enough to reach your store gives you another turn. Chain those first.", art: <Row top="444444" bottom="444442" mark={4} /> },
  { title: "Capture across", body: "If your last seed lands in one of your empty pits, you take it plus everything in the computer's pit straight above it.", art: <Row top="447444" bottom="100044" mark={2} /> },
];
