/** Odd Tile: a floating board of identical moon tiles; one moon is turned, and its tile lifts out lit green. */
export default ({ rnd, repeat }) => {
  const w = 44, h = 26, cx0 = 150, cy0 = 176, t = 15, k = 0.9;
  const f = (v) => v.toFixed(0);
  const moon = `M-3,-14 A14.5,14.5 0 1 0 13,7 A11.5,11.5 0 1 1 -3,-14 Z`;
  const tile = (c, r) => {
    const odd = c === 2 && r === 1;
    const cx = cx0 + (c - r) * w, cy = cy0 + (c + r - 2) * h - (odd ? 20 : 0);
    const W = w * k, H = h * k;
    const top = `M${f(cx)},${f(cy - H)} L${f(cx + W)},${f(cy)} L${f(cx)},${f(cy + H)} L${f(cx - W)},${f(cy)} Z`;
    const m = `matrix(${w / 40} ${h / 40} ${-w / 40} ${h / 40} ${f(cx)} ${f(cy)})`;
    return `${odd ? `<ellipse cx="${f(cx)}" cy="${f(cy + 30)}" rx="44" ry="22" fill="#02100f" opacity=".6" filter="url(#oddtile-blur)"/>` : ""}
<path d="M${f(cx - W)},${f(cy)} L${f(cx)},${f(cy + H)} v${t} L${f(cx - W)},${f(cy + t)} Z" fill="${odd ? "#17a374" : "#16264a"}"/>
<path d="M${f(cx + W)},${f(cy)} L${f(cx)},${f(cy + H)} v${t} L${f(cx + W)},${f(cy + t)} Z" fill="${odd ? "#0b6f52" : "#0b1630"}"/>
<path d="${top}" fill="url(#oddtile-${odd ? "lit" : "top"})" stroke="url(#oddtile-${odd ? "lit" : "top"})" stroke-width="3" stroke-linejoin="round"/>
<path d="M${f(cx - W + 5)},${f(cy - 1.5)} L${f(cx)},${f(cy - H - 0.5)} L${f(cx + W - 5)},${f(cy - 1.5)}" fill="none" stroke="${odd ? "#ffffff" : "#9db8ff"}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" opacity="${odd ? 0.95 : 0.5}"/>
<g transform="${m}"><path d="${moon}" transform="translate(2.5 2.5)${odd ? " rotate(118)" : ""}" fill="${odd ? "#eafff5" : "#060d22"}" opacity=".7"/><path d="${moon}" ${odd ? 'transform="rotate(118)" ' : ""}fill="url(#oddtile-${odd ? "moonlit" : "moon"})"/></g>`;
  };
  const order = [[0, 0], [1, 0], [0, 1], [2, 0], [0, 2], [1, 1], [1, 2], [2, 2], [2, 1]];
  return `<defs>
<radialGradient id="oddtile-sky" cx="60%" cy="36%" r="90%"><stop offset="0" stop-color="#128f86"/><stop offset=".45" stop-color="#0a4a55"/><stop offset="1" stop-color="#031320"/></radialGradient>
<linearGradient id="oddtile-top" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#40609e"/><stop offset=".6" stop-color="#27407a"/><stop offset="1" stop-color="#1b2c5c"/></linearGradient>
<linearGradient id="oddtile-lit" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d8ffe9"/><stop offset=".5" stop-color="#6df5b4"/><stop offset="1" stop-color="#22c98a"/></linearGradient>
<linearGradient id="oddtile-moon" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2b8"/><stop offset="1" stop-color="#ffb63a"/></linearGradient>
<linearGradient id="oddtile-moonlit" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1d3a7c"/><stop offset="1" stop-color="#0c1b46"/></linearGradient>
<radialGradient id="oddtile-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#8dffc9" stop-opacity=".8"/><stop offset=".45" stop-color="#3fe3a0" stop-opacity=".25"/><stop offset="1" stop-color="#3fe3a0" stop-opacity="0"/></radialGradient>
<filter id="oddtile-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="oddtile-bg">
<rect width="300" height="400" fill="url(#oddtile-sky)"/>
<g fill="none" stroke="#a9fff0" opacity=".12">${repeat(9, (i) => `<ellipse cx="150" cy="${200 + i * 4}" rx="${60 + i * 34}" ry="${34 + i * 19}" stroke-width="${i % 2 ? 0.6 : 1.1}"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#dffff6" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="oddtile-mid">
<ellipse cx="150" cy="272" rx="138" ry="56" fill="#010a0f" opacity=".7" filter="url(#oddtile-blur)"/>
<ellipse cx="194" cy="150" rx="120" ry="90" fill="url(#oddtile-halo)"/>
${order.slice(0, 8).map(([c, r]) => tile(c, r)).join("")}
</g>
<g id="oddtile-hero">
${tile(2, 1)}
<g stroke="#eafff5" stroke-linecap="round" stroke-width="2.2">${repeat(7, (i) => { const a = -Math.PI + (i / 6) * Math.PI, x = 194, y = 128; return `<path d="M${f(x + Math.cos(a) * 58)},${f(y + Math.sin(a) * 40)} L${f(x + Math.cos(a) * (70 + (i % 2) * 9))},${f(y + Math.sin(a) * (49 + (i % 2) * 8))}" opacity="${i % 2 ? 0.9 : 0.55}"/>`; })}</g>
${repeat(6, () => `<circle cx="${(140 + rnd() * 110).toFixed(0)}" cy="${(60 + rnd() * 80).toFixed(0)}" r="${(rnd() * 1.8 + 0.8).toFixed(1)}" fill="#eafff5" opacity="${(rnd() * 0.5 + 0.4).toFixed(2)}"/>`)}
</g>`;
};
