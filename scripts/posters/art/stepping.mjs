/** Stepping Stones: numbered stones on dark water; a glowing trail hops 6 → 18 → 9 → 45, each step dividing the last, goal 5 ahead. */
export default ({ rnd, repeat }) => {
  const DG = ["M5,0 C-1,0 -1,16 5,16 C11,16 11,0 5,0Z", "M2,4 L6,0 V16", "", "", "M7,16 V0 L0,11 H10", "M9,0 H2 L1,7 C4,5 10,6 10,11 C10,17 3,17 1,14", "M8,0 C3,2 1,7 1,11 C1,17 9,17 9,11 C9,6 2,6 1,11", "M1,0 H9 L4,16", "M5,0 C0,0 0,7 5,7 C10,7 10,0 5,0 M5,7 C-1,7 -1,16 5,16 C11,16 11,7 5,7", "M9,5 C9,-1 1,-1 1,5 C1,10 8,10 9,5 C9,9 7,14 2,16"];
  const T = "scale(1 .7) rotate(45)", P = 68, CY = 182;
  // grid cells [col,row,number,state]: 2 = visited, 3 = landing now, 1 = goal, 0 = other
  const cells = [[0, 0, 6, 2], [1, 0, 18, 2], [2, 0, 10, 0], [0, 1, 7, 0], [1, 1, 9, 2], [2, 1, 45, 3], [0, 2, 14, 0], [1, 2, 8, 0], [2, 2, 5, 1]];
  const scr = (c, r) => [150 + ((c - 1) - (r - 1)) * P * 0.7071, CY + ((c - 1) + (r - 1)) * P * 0.7071 * 0.7];
  const slab = (c, r, dy, fill, extra = "") => `<g transform="translate(150 ${CY + dy}) ${T}"><rect x="${(c - 1) * P - 29}" y="${(r - 1) * P - 29}" width="58" height="58" rx="13" fill="${fill}" ${extra}/></g>`;
  const num = (n, x, y, col, w) => { const s = String(n), k = s.length > 1 ? 1.4 : 1.75, wd = (s.length * 12 - 2) * k; return `<g transform="translate(${(x - wd / 2).toFixed(1)} ${(y - 8 * k).toFixed(1)}) scale(${k})" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${[...s].map((ch, i) => `<path d="${DG[ch]}"${i ? ` transform="translate(${i * 12} 0)"` : ""}/>`).join("")}</g>`; };
  const order = [...cells].sort((a, b) => a[0] + a[1] - b[0] - b[1]);
  const hop = (a, b, o) => { const [x0, y0] = scr(...a), [x1, y1] = scr(...b); return `<path d="M${x0.toFixed(1)},${(y0 - 12).toFixed(1)} Q${((x0 + x1) / 2).toFixed(1)},${(Math.min(y0, y1) - 52).toFixed(1)} ${x1.toFixed(1)},${(y1 - 12).toFixed(1)}" opacity="${o}"/>`; };
  const [ox, oy] = scr(2, 1);
  return `<defs>
<radialGradient id="stepping-sky" cx="50%" cy="42%" r="88%"><stop offset="0" stop-color="#1b7c9e"/><stop offset=".42" stop-color="#0b3354"/><stop offset="1" stop-color="#030a18"/></radialGradient>
<radialGradient id="stepping-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff3b0" stop-opacity=".95"/><stop offset=".45" stop-color="#ffb23d" stop-opacity=".35"/><stop offset="1" stop-color="#ffb23d" stop-opacity="0"/></radialGradient>
<linearGradient id="stepping-lit" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b8"/><stop offset=".5" stop-color="#ffc040"/><stop offset="1" stop-color="#f07a1c"/></linearGradient>
<linearGradient id="stepping-now" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ffe08a"/></linearGradient>
<linearGradient id="stepping-st" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5f8fb0"/><stop offset="1" stop-color="#2a4a70"/></linearGradient>
<filter id="stepping-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<g id="stepping-bg">
<rect width="300" height="400" fill="url(#stepping-sky)"/>
<g fill="none" stroke="#a9ecff">${repeat(7, (i) => `<ellipse cx="150" cy="${CY + 8}" rx="${96 + i * 34}" ry="${(96 + i * 34) * 0.7}" opacity="${(0.24 - i * 0.03).toFixed(2)}"/>`)}</g>
<g stroke="#c9f4ff" stroke-linecap="round" opacity=".16">${repeat(16, () => `<path d="M${(rnd() * 280).toFixed(0)},${(20 + rnd() * 370).toFixed(0)} h${(10 + rnd() * 34).toFixed(0)}" stroke-width="${(rnd() * 1.2 + 0.6).toFixed(1)}"/>`)}</g>
${repeat(28, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#e0f8ff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="stepping-mid">
<ellipse cx="150" cy="${CY + 30}" rx="140" ry="74" fill="#01060f" opacity=".6" filter="url(#stepping-blur)"/>
${order.map(([c, r, , st]) => slab(c, r, 22, st >= 2 ? "#7a3408" : "#0b1c38") + slab(c, r, 15, st >= 2 ? "#b8560f" : "#17335a")).join("")}
</g>
<g id="stepping-hero">
${order.map(([c, r, n, st]) => { const [x, y] = scr(c, r); return (st >= 2 ? `<ellipse cx="${x.toFixed(1)}" cy="${(y + 8).toFixed(1)}" rx="${st === 3 ? 76 : 56}" ry="${st === 3 ? 48 : 36}" fill="url(#stepping-halo)" opacity="${st === 3 ? 1 : 0.55}"/>` : "") + slab(c, r, 7, st === 3 ? "url(#stepping-now)" : st === 2 ? "url(#stepping-lit)" : "url(#stepping-st)", `stroke="${st === 1 ? "#ffd98a" : "#fff"}" stroke-opacity="${st ? 0.9 : 0.35}" stroke-width="${st === 1 ? 2.6 : 1.6}"${st === 1 ? ` stroke-dasharray="6 5"` : ""}`) + num(n, x, y + 7, st >= 2 ? "#5a2404" : st === 1 ? "#ffe6a8" : "#cfe3f5", st ? 3 : 2.6); }).join("")}
<g fill="none" stroke="#fff6cf" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="1 7">${hop([0, 0], [1, 0], 0.6)}${hop([1, 0], [1, 1], 0.75)}</g>
<g fill="none" stroke-linecap="round">${repeat(4, (i) => `<path d="M${scr(1, 1)[0].toFixed(1)},${(scr(1, 1)[1] - 12).toFixed(1)} Q${((scr(1, 1)[0] + ox) / 2).toFixed(1)},${(scr(1, 1)[1] - 66).toFixed(1)} ${ox.toFixed(1)},${(oy - 14).toFixed(1)}" stroke="#ffe9a0" stroke-width="${16 - i * 4}" opacity="${(0.1 + i * 0.1).toFixed(2)}"/>`)}</g>
<g fill="none" stroke="#fff" stroke-linecap="round">${[1, 2].map((i) => `<ellipse cx="${ox.toFixed(1)}" cy="${(oy + 7).toFixed(1)}" rx="${44 + i * 13}" ry="${(44 + i * 13) * 0.7}" stroke-width="${3 - i}" opacity="${(0.8 - i * 0.25).toFixed(2)}"/>`).join("")}</g>
${repeat(12, () => `<circle cx="${(30 + rnd() * 240).toFixed(0)}" cy="${(50 + rnd() * 230).toFixed(0)}" r="${(rnd() * 1.8 + 0.6).toFixed(1)}" fill="#fff3c2" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
