/** Gears: a purple motor gear drives a steel idler and a big gold gear, sparks at the teeth. Which way does the gold one go? */
export default ({ rnd, repeat }) => {
  const m = 7.4, rad = (d) => (d * Math.PI) / 180, f = (v) => v.toFixed(1);
  const G = [{ x: 82, y: 108, n: 14, ph: 30, k: "p" }, { x: 158.9, y: 152.4, n: 10, ph: 228, k: "s" }, { x: 204.1, y: 237.3, n: 16, ph: 262, k: "g" }];
  const teeth = (n) => { const r = (n * m) / 2, ri = r - 5.3, ro = r + 5.1, p = 360 / n; let d = ""; for (let i = 0; i < n; i++) { const c = i * p; d += [[c - p * 0.3, ri], [c - p * 0.15, ro], [c + p * 0.15, ro], [c + p * 0.3, ri]].map(([t, q], j) => `${i + j ? "L" : "M"}${f(Math.cos(rad(t)) * q)},${f(Math.sin(rad(t)) * q)}`).join(""); } return d + "Z"; };
  const gear = (g, edge, dark) => { const r = (g.n * m) / 2; return `<g transform="translate(${g.x} ${g.y})"><circle cx="5" cy="9" r="${f(r + 3)}" fill="#04050a" opacity=".45"/>
<g transform="rotate(${g.ph})"><path d="${teeth(g.n)}" fill="url(#gears-${g.k})" stroke="${edge}" stroke-width="1.1" stroke-linejoin="round"/>
<g fill="${dark}">${repeat(g.n > 10 ? 6 : 5, (i) => { const t = rad((i * 360) / (g.n > 10 ? 6 : 5)); return `<circle cx="${f(Math.cos(t) * r * 0.52)}" cy="${f(Math.sin(t) * r * 0.52)}" r="${f(r * 0.17)}"/>`; })}</g></g>
<circle r="${f(r - 8)}" fill="none" stroke="${dark}" stroke-width="1.6" opacity=".55"/>
<path d="M${f(-(r - 11) * 0.5)},${f(-(r - 11) * 0.866)} A${f(r - 11)},${f(r - 11)} 0 0 0 ${f(-(r - 11))},0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"/>
<circle r="${f(r * 0.25)}" fill="${dark}"/><circle r="${f(r * 0.16)}" fill="url(#gears-hub)"/><circle cx="-1.5" cy="-1.5" r="1.6" fill="#fff" opacity=".9"/></g>`; };
  const pt = (g, deg, r) => `${f(g.x + Math.cos(rad(deg)) * r)},${f(g.y + Math.sin(rad(deg)) * r)}`;
  const spark = (x, y) => `<g transform="translate(${x} ${y})"><circle r="16" fill="url(#gears-spark)"/><g stroke="#fff6d0" stroke-linecap="round">${repeat(9, (i) => { const t = rad(i * 40 + 12), l = 9 + rnd() * 12; return `<path d="M${f(Math.cos(t) * 4)},${f(Math.sin(t) * 4)} L${f(Math.cos(t) * l)},${f(Math.sin(t) * l)}" stroke-width="${f(rnd() + 0.8)}"/>`; })}</g><circle r="3" fill="#fff"/></g>`;
  const grad = (k, c) => `<linearGradient id="gears-${k}" gradientUnits="userSpaceOnUse" x1="-40" y1="-50" x2="40" y2="50"><stop offset="0" stop-color="${c[0]}"/><stop offset=".45" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient>`;
  return `<defs>
<radialGradient id="gears-sky" cx="55%" cy="45%" r="85%"><stop offset="0" stop-color="#4a5878"/><stop offset=".45" stop-color="#1d2440"/><stop offset="1" stop-color="#06070f"/></radialGradient>
<radialGradient id="gears-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd46a" stop-opacity=".55"/><stop offset=".5" stop-color="#ffb03a" stop-opacity=".14"/><stop offset="1" stop-color="#ffb03a" stop-opacity="0"/></radialGradient>
<radialGradient id="gears-halo2" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#a28bff" stop-opacity=".6"/><stop offset="1" stop-color="#7a5cff" stop-opacity="0"/></radialGradient>
<radialGradient id="gears-spark" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".4" stop-color="#ffe08a" stop-opacity=".4"/><stop offset="1" stop-color="#ffe08a" stop-opacity="0"/></radialGradient>
<radialGradient id="gears-hub" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#b9c2d6"/><stop offset="1" stop-color="#4a5470"/></radialGradient>
${grad("p", ["#d9ccff", "#8a6cf5", "#3f24a8"])}${grad("s", ["#eef2fa", "#8d99b5", "#3a4460"])}${grad("g", ["#fff6c4", "#ffc23f", "#c9691a"])}
<filter id="gears-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="gears-bg">
<rect width="300" height="400" fill="url(#gears-sky)"/>
<g stroke="#a9b8e0" stroke-width=".7" opacity=".1">${repeat(13, (i) => `<path d="M${i * 25},0 V400 M0,${i * 25 + 12} H300"/>`)}<path d="M0,337 H300 M0,362 H300 M0,387 H300"/></g>
<g fill="none" stroke="#c4d0f0" opacity=".16">${G.map((g) => `<circle cx="${g.x}" cy="${g.y}" r="${f((g.n * m) / 2 + 16)}" stroke-dasharray="2 6"/><path d="M${g.x - 8},${g.y} h16 M${g.x},${g.y - 8} v16"/>`).join("")}<path d="M${G[0].x},${G[0].y} L${G[1].x},${G[1].y} L${G[2].x},${G[2].y}"/></g>
${repeat(26, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#e3e9ff" opacity="${(rnd() * 0.4 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="gears-mid">
<circle cx="${G[2].x}" cy="${G[2].y}" r="120" fill="url(#gears-halo)"/><circle cx="${G[0].x}" cy="${G[0].y}" r="92" fill="url(#gears-halo2)"/>
<ellipse cx="170" cy="262" rx="110" ry="50" fill="#03040a" opacity=".5" filter="url(#gears-blur)"/>
${repeat(3, (i) => `<path d="M${pt(G[2], 30 + i * 6, 74 + i * 7)} A${74 + i * 7},${74 + i * 7} 0 0 1 ${pt(G[2], 75 + i * 9, 74 + i * 7)}" fill="none" stroke="#ffd98a" stroke-width="1.6" stroke-linecap="round" opacity="${0.5 - i * 0.13}"/>`)}
</g>
<g id="gears-hero">
${gear(G[1], "#f4f7ff", "#1a2036")}${gear(G[0], "#efe9ff", "#22105e")}${gear(G[2], "#fff8d6", "#6a2f0c")}
${spark(126.9, 133.9)}${spark(176.3, 185.1)}
<path d="M${pt(G[0], 150, 70)} A70,70 0 0 1 ${pt(G[0], 258, 70)}" fill="none" stroke="#e5dcff" stroke-width="3.4" stroke-linecap="round"/>
<path d="M${pt(G[0], 272, 70)} L${pt(G[0], 256, 79)} L${pt(G[0], 256, 61)}Z" fill="#e5dcff"/>
<path d="M${pt(G[2], -62, 77)} A77,77 0 0 1 ${pt(G[2], 8, 77)}" fill="none" stroke="#fff0b8" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="7 7"/>
<path d="M${pt(G[2], 20, 77)} L${pt(G[2], 6, 86)} L${pt(G[2], 6, 68)}Z M${pt(G[2], -74, 77)} L${pt(G[2], -60, 86)} L${pt(G[2], -60, 68)}Z" fill="#fff0b8"/>
${repeat(9, () => `<circle cx="${(40 + rnd() * 230).toFixed(0)}" cy="${(40 + rnd() * 250).toFixed(0)}" r="${(rnd() * 1.7 + 0.6).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.5 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
