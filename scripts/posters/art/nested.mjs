/** Nested: nine glass boards floating in a tilted stack of light; one small board glows as the next to play. */
export default ({ rnd, repeat }) => {
  const cx = 150, cy = 98, a = 45, b = 27;
  const f = (n) => n.toFixed(0);
  const Q = (x, y, z = 0) => [cx + (x - y) * a, cy + (x + y) * b - z];
  const P = (x, y, z = 0) => { const q = Q(x, y, z); return `${f(q[0])},${f(q[1])}`; };
  const quad = (x, y, w, z = 0) => `${P(x, y, z)} ${P(x + w, y, z)} ${P(x + w, y + w, z)} ${P(x, y + w, z)}`;
  // small marks: "o" / "x" at cell (i, j) of board (bx, by)
  const O = (x, y, r, z = 0) => { const [X, Y] = Q(x, y, z); return `<ellipse cx="${f(X)}" cy="${f(Y)}" rx="${f(r * a * 1.1)}" ry="${f(r * b * 1.1)}"/>`; };
  const Xm = (x, y, r, z = 0) => `<path d="M${P(x - r * 1.3, y, z)} L${P(x + r * 1.3, y, z)} M${P(x, y - r * 1.3, z)} L${P(x, y + r * 1.3, z)}"/>`;
  const small = { 1: "o...x.o..", 3: ".x..o...x", 5: "x.o......", 6: "..x.o.x..", 7: "o..x....." };
  const big = { 0: "o", 4: "o", 2: "x", 8: "x" };
  let boards = "", glow = "";
  for (let k = 0; k < 9; k++) {
    const bx = k % 3, by = (k / 3) | 0, z = k === 5 ? 24 : 0, g = 0.07;
    let s = `<polygon points="${quad(bx + g, by + g, 1 - 2 * g, z)}" fill="url(#nested-${k === 5 ? "lit" : "glass"})" stroke="${k === 5 ? "#fff" : "#b6a8ff"}" stroke-width="${k === 5 ? 1.8 : 1}" stroke-opacity="${k === 5 ? 1 : 0.6}"/>`;
    if (big[k]) s += `<g fill="none" stroke="${big[k] === "o" ? "#fff6dc" : "#6fd8ff"}" stroke-width="13" stroke-linecap="round" opacity=".25">${big[k] === "o" ? O(bx + 0.5, by + 0.5, 0.25, 3) : Xm(bx + 0.5, by + 0.5, 0.25, 3)}</g><g fill="none" stroke="${big[k] === "o" ? "#fff6dc" : "#6fd8ff"}" stroke-width="7" stroke-linecap="round">${big[k] === "o" ? O(bx + 0.5, by + 0.5, 0.25, 3) : Xm(bx + 0.5, by + 0.5, 0.25, 3)}</g>`;
    else {
      const c = (1 - 2 * g) / 3;
      s += `<path d="M${P(bx + g + c, by + g, z)} L${P(bx + g + c, by + 1 - g, z)} M${P(bx + g + 2 * c, by + g, z)} L${P(bx + g + 2 * c, by + 1 - g, z)} M${P(bx + g, by + g + c, z)} L${P(bx + 1 - g, by + g + c, z)} M${P(bx + g, by + g + 2 * c, z)} L${P(bx + 1 - g, by + g + 2 * c, z)}" stroke="${k === 5 ? "#fff" : "#cfc4ff"}" stroke-width="1" opacity="${k === 5 ? 0.9 : 0.5}"/>`;
      let os = "", xs = "";
      [...small[k]].forEach((ch, i) => { const x = bx + g + c * ((i % 3) + 0.5), y = by + g + c * (((i / 3) | 0) + 0.5); if (ch === "o") os += O(x, y, 0.085, z); if (ch === "x") xs += Xm(x, y, 0.08, z); });
      s += `<g fill="none" stroke-width="3" stroke-linecap="round"><g stroke="#fff6dc">${os}</g><g stroke="#6fd8ff">${xs}</g></g>`;
    }
    if (k === 5) glow = s; else boards += s;
  }
  const [gx, gy] = Q(2.5, 1.5, 24);
  return `<defs>
<radialGradient id="nested-sky" cx="50%" cy="42%" r="88%"><stop offset="0" stop-color="#4a3ad0"/><stop offset=".45" stop-color="#1d1470"/><stop offset="1" stop-color="#05031c"/></radialGradient>
<linearGradient id="nested-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8f7cff" stop-opacity=".75"/><stop offset="1" stop-color="#2a1c88" stop-opacity=".8"/></linearGradient>
<linearGradient id="nested-lit" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a0"/><stop offset="1" stop-color="#ff9a4a"/></linearGradient>
<radialGradient id="nested-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff0b8" stop-opacity=".9"/><stop offset=".45" stop-color="#ffb04a" stop-opacity=".3"/><stop offset="1" stop-color="#ffb04a" stop-opacity="0"/></radialGradient>
<linearGradient id="nested-beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".6"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></linearGradient>
<filter id="nested-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<g id="nested-bg">
<rect width="300" height="400" fill="url(#nested-sky)"/>
<g stroke="#b8a8ff" stroke-width="1" opacity=".12">${repeat(12, (i) => `<path d="M${-340 + i * 62},400 l480,-281 M${640 - i * 62},400 l-480,-281"/>`)}</g>
${repeat(30, () => `<circle cx="${f(rnd() * 300)}" cy="${f(rnd() * 400)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#e6e0ff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="nested-mid">
<ellipse cx="150" cy="300" rx="130" ry="30" fill="#02010c" opacity=".75" filter="url(#nested-blur)"/>
<polygon points="${quad(0, 0, 3, -46)}" fill="#3a2cb0" opacity=".16"/>
<polygon points="${quad(0, 0, 3, -24)}" fill="#3a2cb0" opacity=".28"/>
<polygon points="${P(0, 3)} ${P(3, 3)} ${P(3, 3, -12)} ${P(0, 3, -12)}" fill="#2a1e90"/>
<polygon points="${P(3, 3)} ${P(3, 0)} ${P(3, 0, -12)} ${P(3, 3, -12)}" fill="#150e58"/>
<polygon points="${quad(0, 0, 3)}" fill="#120a50" stroke="#d8d0ff" stroke-width="1.4"/>
<circle cx="${f(gx)}" cy="${f(gy)}" r="84" fill="url(#nested-halo)"/>
</g>
<g id="nested-hero">
${boards}
<polygon points="${quad(2.07, 1.07, 0.86)}" fill="#05031c" opacity=".55"/>
<polygon points="${P(2.07, 1.93, 24)} ${P(2.93, 1.07, 24)} ${f(gx + 60)},-10 ${f(gx - 60)},-10" fill="url(#nested-beam)" opacity=".5"/>
${glow}
<path d="M${P(1.5, 0.3, 8)} Q${f(gx - 6)},${f(gy - 70)} ${f(gx)},${f(gy - 8)}" fill="none" stroke="#fff3c9" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round"/>
<g fill="#fff3c9">${repeat(14, () => `<circle cx="${f(gx - 50 + rnd() * 90)}" cy="${f(gy - 90 + rnd() * 110)}" r="${(rnd() * 1.6 + 0.5).toFixed(1)}" opacity="${(0.4 + rnd() * 0.5).toFixed(1)}"/>`)}</g>
</g>`;
};
