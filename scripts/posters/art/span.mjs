/** Span: a slab of hex prisms; the keystone drops into the pale chain and the road from top to bottom lights up. */
export default ({ rnd, repeat }) => {
  const S = 40, R = 23.2, K = 0.86, ox = 30, oy = 128;
  const f = (n) => n.toFixed(0);
  const C = (r, c) => [ox + S * (c + r * 0.5), oy + r * S * 0.866 * K];
  const hex = (x, y, z, k, h = z + 8) => {
    const v = [0, 1, 2, 3, 4, 5].map((i) => { const an = ((i * 60 - 90) * Math.PI) / 180; return [x + Math.cos(an) * R, y + Math.sin(an) * R * K - z]; });
    const p = (i, d = 0) => `${f(v[i][0])},${f(v[i][1] + d)}`, top = `<polygon points="${v.map((_, i) => p(i)).join(" ")}" fill="url(#span-${k})"/>`;
    return k === "e" ? `<polygon points="${p(4)} ${p(3)} ${p(2)} ${p(2, h)} ${p(3, h)} ${p(4, h)}" fill="#0c1826"/>` + top : `<polygon points="${p(4)} ${p(3)} ${p(3, h)} ${p(4, h)}" fill="url(#span-${k}l)"/><polygon points="${p(3)} ${p(2)} ${p(2, h)} ${p(3, h)}" fill="url(#span-${k}r)"/>` + top;
  };
  const you = ["0,3", "1,3", "3,2", "4,1"], ai = ["2,0", "2,1", "2,3", "2,4", "3,3", "1,1"], gold = ["4,3"];
  let board = "";
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) { const id = `${r},${c}`, [x, y] = C(r, c); if (id === "2,2") { board += hex(x, y, -3, "e"); continue; }
    board += you.includes(id) ? hex(x, y, 13, "y") : ai.includes(id) ? hex(x, y, 6, "a") : gold.includes(id) ? hex(x, y, 6, "g") : hex(x, y, 0, "e"); }
  const chain = [[0, 3], [1, 3], [2, 2], [3, 2], [4, 1]].map(([r, c]) => C(r, c));
  const cd = "M" + chain.map(([x, y], i) => `${f(x)},${f(y - (i === 2 ? 24 : 13))}`).join(" L");
  const [kx, ky] = C(2, 2);
  const grad = (id, c1, c2, v) => `<linearGradient id="span-${id}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`;
  return `<defs>
<radialGradient id="span-sky" cx="50%" cy="44%" r="88%"><stop offset="0" stop-color="#1f6f9a"/><stop offset=".45" stop-color="#0c2c52"/><stop offset="1" stop-color="#02060f"/></radialGradient>
${grad("e", "#5f8cb0", "#22405e")}
${grad("y", "#ffffff", "#e6d4a8")}${grad("yl", "#c9b48a", "#7c6846", 1)}${grad("yr", "#8a7450", "#4a3c26", 1)}
${grad("a", "#6f7fb8", "#232a52")}${grad("al", "#232a52", "#0c0f24", 1)}${grad("ar", "#161a38", "#06070f", 1)}
${grad("g", "#fff0a8", "#e09a2a")}${grad("gl", "#b87820", "#5c360c", 1)}${grad("gr", "#7c4c12", "#2c1806", 1)}
<radialGradient id="span-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#eafff4" stop-opacity=".95"/><stop offset=".4" stop-color="#7dffd0" stop-opacity=".35"/><stop offset="1" stop-color="#7dffd0" stop-opacity="0"/></radialGradient>
<linearGradient id="span-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfffe6" stop-opacity="0"/><stop offset="1" stop-color="#eafff4" stop-opacity=".7"/></linearGradient>
<filter id="span-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="span-bg">
<rect width="300" height="400" fill="url(#span-sky)"/>
<g fill="none" stroke="#a8e6ff" stroke-width="1" opacity=".1">${repeat(18, (i) => { const x = (i % 6) * 60 + (((i / 6) | 0) % 2) * 30 - 10, y = ((i / 6) | 0) * 52 + 44; return `<path d="M${x},${y - 34} l30,17 v34 l-30,17 l-30,-17 v-34Z"/>`; })}</g>
${repeat(20, () => `<circle cx="${f(rnd() * 300)}" cy="${f(rnd() * 400)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#dff6ff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="span-mid" transform="rotate(-7 150 190)">
<ellipse cx="150" cy="300" rx="150" ry="30" fill="#01040a" opacity=".75" filter="url(#span-blur)"/>
<path d="${cd}" fill="none" stroke="#7dffd0" stroke-width="70" stroke-linecap="round" stroke-linejoin="round" opacity=".13"/>
</g>
<g id="span-hero" transform="rotate(-7 150 190)">
<g stroke="#dff6ff" stroke-opacity=".5" stroke-width=".9" stroke-linejoin="round">${board}</g>
<ellipse cx="${f(kx)}" cy="${f(ky - 6)}" rx="20" ry="12" fill="#eafff4" opacity=".35"/>
<path d="${cd}" fill="none" stroke="#7dffd0" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" opacity=".35"/>
<path d="${cd}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
<rect x="${f(kx - 20)}" y="-40" width="40" height="${f(ky + 4)}" fill="url(#span-beam)" opacity=".4"/>
<g stroke="#fff" stroke-linecap="round" stroke-width="1.7">${repeat(7, (i) => `<path d="M${f(kx - 18 + i * 6)},${f(ky - 48 - rnd() * 10)} v-${f(20 + rnd() * 54)}" opacity="${(0.35 + rnd() * 0.5).toFixed(1)}"/>`)}</g>
<circle cx="${f(kx)}" cy="${f(ky - 24)}" r="46" fill="url(#span-halo)" opacity=".7"/>
<g stroke="#fff" stroke-width="1.2" stroke-linejoin="round">${hex(kx, ky, 24, "y", 14)}</g>
<g fill="#fff" opacity=".9">${chain.map(([x, y], i) => `<circle cx="${f(x)}" cy="${f(y - (i === 2 ? 24 : 13))}" r="${i === 2 ? 5 : 3.4}"/>`).join("")}</g>
<g fill="#eafff4">${repeat(16, () => `<circle cx="${f(kx - 70 + rnd() * 140)}" cy="${f(ky - 110 + rnd() * 150)}" r="${(rnd() * 1.6 + 0.5).toFixed(1)}" opacity="${(0.4 + rnd() * 0.5).toFixed(1)}"/>`)}</g>
</g>`;
};
