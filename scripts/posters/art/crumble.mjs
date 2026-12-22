/** Crumble: a floating stone floor breaking away under two sliding pieces, tiles tumbling into a glowing void. */
export default ({ rnd, repeat }) => {
  const cx = 150, cy = 100, a = 34, b = 19.5, T = 17;
  const f = (n) => n.toFixed(0);
  const P = (x, y, z = 0) => `${f(cx + (x - y) * a)},${f(cy + (x + y) * b - z)}`;
  const tile = (x, y, z = 0, g = 0.04) => {
    const A = P(x + g, y + g, z), B = P(x + 1 - g, y + g, z), C = P(x + 1 - g, y + 1 - g, z), D = P(x + g, y + 1 - g, z);
    return `<polygon points="${D} ${C} ${P(x + 1 - g, y + 1 - g, z - T)} ${P(x + g, y + 1 - g, z - T)}" fill="url(#crumble-l)"/><polygon points="${C} ${B} ${P(x + 1 - g, y + g, z - T)} ${P(x + 1 - g, y + 1 - g, z - T)}" fill="url(#crumble-r)"/><polygon points="${A} ${B} ${C} ${D}" fill="url(#crumble-t)"/>`;
  };
  const puck = (x, y, k) => { const X = cx + (x - y) * a, Y = cy + (x + y + 1) * b - 4; return `<ellipse cx="${f(X + 5)}" cy="${f(Y + 5)}" rx="21" ry="12" fill="#0a0620" opacity=".5"/><path d="M${f(X - 19)},${f(Y - 8)} v9 a19,11 0 0 0 38,0 v-9Z" fill="url(#crumble-${k}s)"/><ellipse cx="${f(X)}" cy="${f(Y - 8)}" rx="19" ry="11" fill="url(#crumble-${k})"/><ellipse cx="${f(X)}" cy="${f(Y - 8)}" rx="12" ry="6.6" fill="none" stroke="${k === "y" ? "#b3a078" : "#8b98c4"}" stroke-width="1.3" opacity=".7"/><ellipse cx="${f(X - 6)}" cy="${f(Y - 11)}" rx="5" ry="2.4" fill="#fff" opacity="${k === "y" ? 0.95 : 0.4}"/>`; };
  const gone = new Set(["1,0", "3,2", "1,3"]);
  let grid = "";
  for (let s = 0; s <= 6; s++) for (let x = 0; x < 4; x++) { const y = s - x; if (y < 0 || y > 3 || gone.has(`${x},${y}`)) continue;
    grid += tile(x, y) + (x === 2 && y === 2 ? `<polygon points="${P(2.1, 2.1)} ${P(2.9, 2.1)} ${P(2.9, 2.9)} ${P(2.1, 2.9)}" fill="#7dffd0" opacity=".45"/>` : "") + (x === 3 && y === 0 ? puck(3, 0, "a") : "") + (x === 2 && y === 2 ? puck(2, 2, "y") : ""); }
  const chip = (x, y, s, r) => `<polygon points="${f(x)},${f(y - s)} ${f(x + s)},${f(y - s * 0.2)} ${f(x + s * 0.3)},${f(y + s)} ${f(x - s)},${f(y + s * 0.3)}" fill="${r > 0.5 ? "#b9bfe6" : "#5a60a0"}" opacity="${(0.5 + r * 0.5).toFixed(1)}"/>`;
  return `<defs>
<radialGradient id="crumble-sky" cx="50%" cy="82%" r="90%"><stop offset="0" stop-color="#41e0ff"/><stop offset=".22" stop-color="#2a6fd0"/><stop offset=".55" stop-color="#2b1672"/><stop offset="1" stop-color="#07031a"/></radialGradient>
<linearGradient id="crumble-t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3f1ff"/><stop offset=".5" stop-color="#b6b9e6"/><stop offset="1" stop-color="#7d82c4"/></linearGradient>
<linearGradient id="crumble-l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a62c0"/><stop offset="1" stop-color="#2f2a78"/></linearGradient>
<linearGradient id="crumble-r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3e3890"/><stop offset="1" stop-color="#191548"/></linearGradient>
<radialGradient id="crumble-y" cx="34%" cy="30%" r="80%"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#f6ecd2"/><stop offset="1" stop-color="#c4b086"/></radialGradient>
<linearGradient id="crumble-ys" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e6d6ae"/><stop offset="1" stop-color="#7c6a48"/></linearGradient>
<radialGradient id="crumble-a" cx="34%" cy="30%" r="80%"><stop offset="0" stop-color="#7684b0"/><stop offset=".6" stop-color="#2c3350"/><stop offset="1" stop-color="#141828"/></radialGradient>
<linearGradient id="crumble-as" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a3150"/><stop offset="1" stop-color="#07080f"/></linearGradient>
<radialGradient id="crumble-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#c9fff0" stop-opacity=".85"/><stop offset=".5" stop-color="#5fe8d0" stop-opacity=".25"/><stop offset="1" stop-color="#5fe8d0" stop-opacity="0"/></radialGradient>
<filter id="crumble-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<g id="crumble-bg">
<rect width="300" height="400" fill="url(#crumble-sky)"/>
<g fill="none" stroke="#bff4ff" stroke-width="1">${repeat(6, (i) => `<ellipse cx="150" cy="340" rx="${40 + i * 44}" ry="${f((40 + i * 44) * 0.42)}" opacity="${(0.3 - i * 0.045).toFixed(2)}"/>`)}</g>
<g stroke="#d9f6ff" stroke-linecap="round">${repeat(14, () => { const x = rnd() * 300, y = 150 + rnd() * 200; return `<path d="M${f(x)},${f(y)} v${f(14 + rnd() * 40)}" stroke-width="${(rnd() * 1.2 + 0.5).toFixed(1)}" opacity="${(rnd() * 0.3 + 0.08).toFixed(2)}"/>`; })}</g>
${repeat(18, () => `<circle cx="${f(rnd() * 300)}" cy="${f(rnd() * 400)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#e2e4ff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="crumble-mid">
<ellipse cx="150" cy="300" rx="120" ry="30" fill="#04020f" opacity=".5" filter="url(#crumble-blur)"/>
<g opacity=".45" transform="translate(206 330) scale(.5) rotate(24) translate(-150 -120)">${tile(1, 1)}</g>
<g opacity=".7" transform="translate(96 330) scale(.62) rotate(-32) translate(-150 -120)">${tile(1, 1)}</g>
<g transform="rotate(-16 82 236)">${tile(1, 3, -40)}</g>
${repeat(10, () => { const x = 30 + rnd() * 240, y = 250 + rnd() * 110, r = rnd(); return `<path d="M${f(x)},${f(y - 8)} v-${f(10 + r * 26)}" stroke="#d9f6ff" stroke-width="1" opacity=".3"/>` + chip(x, y, 2 + r * 5, r); })}
<circle cx="${cx}" cy="${f(cy + 5 * b - 6)}" r="88" fill="url(#crumble-halo)"/>
</g>
<g id="crumble-hero">
<g stroke="#f4f1ff" stroke-width=".9" stroke-opacity=".55" stroke-linejoin="round">${grid}</g>
<g fill="none" stroke="#2a2668" stroke-width="1.1" stroke-linecap="round" opacity=".8"><path d="M${P(1.1, 2.3)} l8,3 l3,7 l9,1 M${P(2.2, 1.05)} l5,7 l-3,6 l7,5 M${P(1.5, 1.08)} l-2,6 l6,4 M${P(2.95, 2.5)} l-9,2 l-4,6"/></g>
<path d="M78,188 H140" stroke="#eafff6" stroke-width="17" stroke-linecap="round" opacity=".16"/>
<g stroke="#fff" stroke-linecap="round" stroke-width="1.6">${repeat(5, (i) => `<path d="M${f(58 + rnd() * 34)},${180 + i * 4} H${128 - Math.abs(i - 2) * 3}" opacity="${(0.35 + rnd() * 0.5).toFixed(1)}"/>`)}</g>
${repeat(6, () => chip(50 + rnd() * 70, 206 + rnd() * 50, 1.5 + rnd() * 3.5, rnd()))}
<g fill="#eafff6">${repeat(10, () => `<circle cx="${f(110 + rnd() * 90)}" cy="${f(150 + rnd() * 70)}" r="${(rnd() * 1.4 + 0.5).toFixed(1)}" opacity="${(0.4 + rnd() * 0.5).toFixed(1)}"/>`)}</g>
</g>`;
};
