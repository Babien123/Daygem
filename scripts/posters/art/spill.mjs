/** Spill: a board of jewel tiles; the blue patch from the top corner swells and splashes over its neighbours, the ruby patch waits opposite. */
export default ({ rnd, repeat }) => {
  const cx = 150, cy = 104, a = 27.5, b = 16;
  const f = (n) => n.toFixed(0);
  const Q = (x, y, z = 0) => [cx + (x - y) * a, cy + (x + y) * b - z];
  const P = (x, y, z = 0) => { const q = Q(x, y, z); return `${f(q[0])},${f(q[1])}`; };
  const COL = { r: "#e2504e", m: "#f0b03c", j: "#3fc490", s: "#3fa8ff", v: "#a07cf0", p: "#efe8d6", k: "#1c1e2a" };
  const dark = (h, k) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");
  const rows = ["sssmj", "sssvp", "sSkjm", "Smvrr", "jpmrr"];
  const tile = (x, y, ch) => { const c = COL[ch.toLowerCase()], own = ch === "s", z = own ? 11 : ch === "S" ? 6 : ch === "r" ? 5 : ch === "k" ? 2 : 0, g = own || ch === "r" ? 0 : 0.05, h = z + 9;
    return `<polygon points="${P(x + g, y + 1 - g, z)} ${P(x + 1 - g, y + 1 - g, z)} ${P(x + 1 - g, y + g, z)} ${P(x + 1 - g, y + g, z - h)} ${P(x + 1 - g, y + 1 - g, z - h)} ${P(x + g, y + 1 - g, z - h)}" fill="${dark(c, 0.42)}"/><polygon points="${P(x + g, y + g, z)} ${P(x + 1 - g, y + g, z)} ${P(x + 1 - g, y + 1 - g, z)} ${P(x + g, y + 1 - g, z)}" fill="${c}"${own || ch === "S" || ch === "r" ? "" : ' opacity=".8"'}/>`; };
  let board = "";
  for (let s = 0; s <= 8; s++) for (let x = 0; x < 5; x++) { const y = s - x; if (y >= 0 && y < 5) board += tile(x, y, rows[y][x]); }
  const drop = (x, y, r, an) => `<path d="M0,${-r * 2.2} Q${r * 1.1},${-r * 0.2} ${r},${r * 0.3} A${r},${r} 0 1 1 ${-r},${r * 0.3} Q${-r * 1.1},${-r * 0.2} 0,${-r * 2.2}Z" transform="translate(${f(x)} ${f(y)}) rotate(${an})"/>`.replace(/(\d+\.\d)\d+/g, "$1");
  const [hx, hy] = Q(1.2, 1.2, 11);
  const ring = (x, y, z) => { const [X, Y] = Q(x, y, z); return `<ellipse cx="${f(X)}" cy="${f(Y)}" rx="17" ry="10"/><ellipse cx="${f(X)}" cy="${f(Y)}" rx="8" ry="4.6"/>`; };
  return `<defs>
<radialGradient id="spill-sky" cx="42%" cy="34%" r="90%"><stop offset="0" stop-color="#2a5aa8"/><stop offset=".4" stop-color="#1c2452"/><stop offset="1" stop-color="#05050c"/></radialGradient>
<linearGradient id="spill-gloss" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".45" stop-color="#fff" stop-opacity=".04"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>
<linearGradient id="spill-wet" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6f6ff"/><stop offset=".4" stop-color="#6fc4ff"/><stop offset="1" stop-color="#1f78e0"/></linearGradient>
<radialGradient id="spill-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#bfe6ff" stop-opacity=".85"/><stop offset=".45" stop-color="#3fa8ff" stop-opacity=".3"/><stop offset="1" stop-color="#3fa8ff" stop-opacity="0"/></radialGradient>
<filter id="spill-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="spill-bg">
<rect width="300" height="400" fill="url(#spill-sky)"/>
<g fill="none" stroke="#9fd0ff" stroke-width="1">${repeat(6, (i) => `<ellipse cx="${f(hx)}" cy="${f(hy)}" rx="${50 + i * 44}" ry="${f((50 + i * 44) * 0.58)}" opacity="${(0.2 - i * 0.03).toFixed(2)}"/>`)}</g>
${repeat(40, (i) => `<circle cx="${f(rnd() * 300)}" cy="${f(rnd() * 400)}" r="${(rnd() * 1.5 + 0.4).toFixed(1)}" fill="${Object.values(COL)[i % 6]}" opacity="${(rnd() * 0.5 + 0.15).toFixed(2)}"/>`)}
</g>
<g id="spill-mid">
<ellipse cx="150" cy="298" rx="140" ry="30" fill="#010208" opacity=".8" filter="url(#spill-blur)"/>
<polygon points="${P(-0.2, 5.2)} ${P(5.2, 5.2)} ${P(5.2, -0.2)} ${P(5.2, -0.2, -22)} ${P(5.2, 5.2, -22)} ${P(-0.2, 5.2, -22)}" fill="#0a0c18"/>
<polygon points="${P(-0.2, -0.2)} ${P(5.2, -0.2)} ${P(5.2, 5.2)} ${P(-0.2, 5.2)}" fill="#161a2c" stroke="#8fa8e0" stroke-width="1.2" stroke-opacity=".7"/>
<circle cx="${f(hx)}" cy="${f(hy)}" r="110" fill="url(#spill-halo)"/>
</g>
<g id="spill-hero">
<g stroke="#fff" stroke-opacity=".35" stroke-width=".8" stroke-linejoin="round">${board}</g>
<polygon points="${P(0, 0, 11)} ${P(3, 0, 11)} ${P(3, 2, 11)} ${P(1, 2, 11)} ${P(1, 3, 11)} ${P(0, 3, 11)}" fill="url(#spill-wet)" opacity=".85"/>
<polygon points="${P(0, 0, 11)} ${P(3, 0, 11)} ${P(3, 2, 11)} ${P(1, 2, 11)} ${P(1, 3, 11)} ${P(0, 3, 11)}" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>
<path d="M${P(0.3, 0.5, 11)} Q${P(1.2, 0.2, 11)} ${P(2.6, 0.5, 11)} M${P(0.3, 1.4, 11)} Q${P(0.6, 1, 11)} ${P(1.7, 1.3, 11)}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>
<polygon points="${P(0, 0)} ${P(5, 0)} ${P(5, 5)} ${P(0, 5)}" fill="url(#spill-gloss)" opacity=".5"/>
<g fill="none" stroke="#fff" stroke-width="1.6" opacity=".9">${ring(1.5, 2.5, 6)}${ring(0.5, 3.5, 6)}</g>
<g fill="url(#spill-wet)" stroke="#fff" stroke-width=".8">${[[1.9, 2.6, 30, 7, 150], [1.2, 3.3, 44, 5, 190], [2.6, 2.3, 22, 4, 120], [0.6, 3.9, 26, 6, 200], [3.3, 1.5, 28, 5, 100], [3.4, 0.6, 16, 4, 80], [2.2, 3.1, 14, 3, 160], [1.5, 2.9, 58, 4, 185]].map(([x, y, z, r, an]) => { const [X, Y] = Q(x, y, z); return drop(X, Y, r, an); }).join("")}</g>
<g fill="#fff">${repeat(14, () => { const [X, Y] = Q(0.5 + rnd() * 3, 1.5 + rnd() * 2.5, 10 + rnd() * 50); return `<circle cx="${f(X)}" cy="${f(Y)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" opacity="${(0.4 + rnd() * 0.5).toFixed(1)}"/>`; })}</g>
</g>`;
};
