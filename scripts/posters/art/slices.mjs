/** Slices: a pie of seven numbered wedges cut into 3 slices worth 6 each (5+1, 2+4, 3+2+1), one sliding out. */
export default ({ rnd, repeat }) => {
  const F = `font-family="Arial, Helvetica, sans-serif" font-weight="900" text-anchor="middle"`;
  const DG = ["", "M2,4 L6,0 V16", "M1,4 C1,-1 9,-1 9,4 C9,8 1,12 1,16 H9", "M1,2 C4,-1 9,0 9,4 C9,7 6,8 4,8 C7,8 10,9 10,12 C10,17 3,17 1,14", "M7,16 V0 L0,11 H10", "M9,0 H2 L1,7 C4,5 10,6 10,11 C10,17 3,17 1,14"];
  const R = 104, W = 360 / 7, nums = [5, 1, 2, 4, 3, 2, 1];
  const groups = [[0, 2, "a", 5], [2, 4, "b", 5], [4, 7, "c", 24]];
  const pt = (deg, r) => `${(Math.cos((deg - 90) * Math.PI / 180) * r).toFixed(1)},${(Math.sin((deg - 90) * Math.PI / 180) * r * 0.9).toFixed(1)}`;
  const sect = (i0, i1, r) => `M0,0 L${pt(i0 * W, r)} A${r},${(r * 0.9).toFixed(1)} 0 0 1 ${pt(i1 * W, r)}Z`;
  const off = (g) => pt(((g[0] + g[1]) / 2) * W, g[3]).split(",").map(Number);
  const slice = (g, top) => { const [dx, dy] = off(g); return `<g transform="translate(${dx} ${dy})">${top ? `<path d="${sect(g[0], g[1], R)}" fill="url(#slices-${g[2]})" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><path d="${sect(g[0], g[1], R - 9)}" fill="#fff" opacity=".14"/>${repeat(g[1] - g[0] - 1, (k) => `<path d="M${pt((g[0] + k + 1) * W, 30)} L${pt((g[0] + k + 1) * W, R)}" stroke="#fff" stroke-width="1.4" stroke-dasharray="3 5" opacity=".65"/>`)}${repeat(g[1] - g[0], (k) => { const [x, y] = pt((g[0] + k + 0.5) * W, 68).split(",").map(Number); return `<path d="${DG[nums[g[0] + k]]}" transform="translate(${(x - 9).toFixed(1)} ${(y - 14.4).toFixed(1)}) scale(1.8)" fill="none" stroke="#fff" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round"/>`; })}` : `<path d="${sect(g[0], g[1], R)}" fill="url(#slices-${g[2]}d)" transform="translate(0 13)" stroke="url(#slices-${g[2]}d)" stroke-width="2" stroke-linejoin="round"/><path d="${sect(g[0], g[1], R)}" fill="url(#slices-${g[2]}d)" transform="translate(0 7)"/>`}</g>`; };
  const lg = (id, a, b, c, d) => `<linearGradient id="slices-${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><linearGradient id="slices-${id}d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${d}"/></linearGradient>`;
  return `<defs>
<radialGradient id="slices-sky" cx="50%" cy="42%" r="88%"><stop offset="0" stop-color="#6b3a9e"/><stop offset=".45" stop-color="#2c1650"/><stop offset="1" stop-color="#0a0416"/></radialGradient>
<radialGradient id="slices-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".5" stop-color="#ffe3a0" stop-opacity=".3"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
${lg("a", "#ffe27a", "#f58a1f", "#a8500c", "#5a2804")}${lg("b", "#ff9db0", "#e8305e", "#8f1238", "#4d0820")}${lg("c", "#8ef5dc", "#16a89a", "#0b6660", "#053634")}
<radialGradient id="slices-plate" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#4a2a78"/><stop offset="1" stop-color="#1a0b33"/></radialGradient>
<radialGradient id="slices-hub" cx="36%" cy="28%" r="85%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d9c8f5"/></radialGradient>
<filter id="slices-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="slices-bg">
<rect width="300" height="400" fill="url(#slices-sky)"/>
<g fill="none" stroke="#e0ccff" opacity=".1">${repeat(6, (i) => `<ellipse cx="150" cy="180" rx="${130 + i * 34}" ry="${(130 + i * 34) * 0.9}"/>`)}</g>
<g stroke="#e0ccff" stroke-width="1" opacity=".07">${repeat(14, (i) => { const a = (i * 25.7) * Math.PI / 180; return `<path d="M${(150 + Math.cos(a) * 130).toFixed(0)},${(180 + Math.sin(a) * 117).toFixed(0)} L${(150 + Math.cos(a) * 420).toFixed(0)},${(180 + Math.sin(a) * 420).toFixed(0)}"/>`; })}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#f0e6ff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="slices-mid">
<ellipse cx="150" cy="180" rx="160" ry="150" fill="url(#slices-halo)" opacity=".5"/>
<ellipse cx="154" cy="200" rx="124" ry="110" fill="#05020c" opacity=".6" filter="url(#slices-blur)"/>
<ellipse cx="150" cy="186" rx="124" ry="111" fill="#120725"/>
<ellipse cx="150" cy="180" rx="124" ry="111" fill="url(#slices-plate)" stroke="#b79cf0" stroke-opacity=".6" stroke-width="1.4"/>
<ellipse cx="150" cy="180" rx="114" ry="102" fill="none" stroke="#fff" stroke-width="1" opacity=".18"/>
<g transform="translate(150 178)">${groups.map((g) => slice(g, 0)).join("")}</g>
</g>
<g id="slices-hero">
<g transform="translate(150 178)">
${groups.map((g) => slice(g, 1)).join("")}
<g stroke="#fff" stroke-linecap="round">${[0, 2, 4].map((i) => `<path d="M0,0 L${pt(i * W, R + 15)}" stroke-width="9" opacity=".22"/><path d="M${pt(i * W, R + 6)} L${pt(i * W, R + 18)}" stroke-width="3"/>`).join("")}</g>
<g stroke="#fff6cf" stroke-linecap="round" stroke-width="2.6">${repeat(5, (i) => `<path d="M${pt(236 + i * 23, R + 32)} L${pt(236 + i * 23, R + 40 + (i % 2) * 7)}" opacity="${i % 2 ? 0.6 : 0.95}"/>`)}</g>
<circle cy="4" r="27" fill="#150829" opacity=".7"/>
<circle r="27" fill="url(#slices-hub)" stroke="#2c1650" stroke-width="3"/>
<text y="14" font-size="38" fill="#2c1650" ${F}>3</text>
<path d="M-19,-9 Q-15,-20 -2,-22" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>
</g>
${repeat(12, () => `<circle cx="${(30 + rnd() * 240).toFixed(0)}" cy="${(40 + rnd() * 250).toFixed(0)}" r="${(rnd() * 1.8 + 0.6).toFixed(1)}" fill="#fff3c2" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
