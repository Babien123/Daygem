/** Tilt: a tipped crystal labyrinth, the glassy marble rolling downhill past the walls toward glowing hole 2. */
export default ({ rnd, repeat }) => {
  const a = (20 * Math.PI) / 180, S = 1.12;
  const T = (x, y, z = 0) => [152 + (x * Math.cos(a) - y * Math.sin(a)) * S, 190 + (x * Math.sin(a) + y * Math.cos(a)) * 0.64 * S - z];
  const p = (x, y, z) => T(x, y, z).map((n) => +n.toFixed(1)).join(",");
  const W = 84, H = 104, rect = `M${p(-W, -H)} L${p(W, -H)} L${p(W, H)} L${p(-W, H)}Z`;
  const up = (d, n, z0 = 0) => repeat(n, (i) => `<path d="${d}" transform="translate(0 ${-(z0 + i * 2)})" stroke="${i === n - 1 ? "url(#tilt-ice)" : "#1f5f9c"}"/>`);
  const seg = (pts) => "M" + pts.map(([x, y]) => p(x, y)).join(" L");
  const walls = [seg([[-28, -H], [-28, -34]]), seg([[-28, 26], [30, 26], [30, H]]), seg([[30, -52], [W, -52]]), seg([[-W, 48], [-40, 48]])].join(" ");
  const hole = (x, y, n, c, on) => { const [hx, hy] = T(x, y); return `${on ? `<ellipse cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" rx="34" ry="22" fill="url(#tilt-goal)"/>` : ""}<ellipse cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" rx="17" ry="11" fill="#02040c" stroke="${c}" stroke-width="${on ? 3 : 1.6}"/><text x="${hx.toFixed(1)}" y="${(hy + 5).toFixed(1)}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="14" fill="${on ? "#fff" : c}">${n}</text>`; };
  const [mx, my] = T(8, -10);
  const tr = `M${p(-60, -76)} Q${p(-50, -8)} ${p(8, -10)}`;
  return `<defs>
<radialGradient id="tilt-sky" cx="50%" cy="44%" r="85%"><stop offset="0" stop-color="#b8502e"/><stop offset=".5" stop-color="#5a1c1e"/><stop offset="1" stop-color="#160610"/></radialGradient>
<linearGradient id="tilt-board" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a4a9c"/><stop offset=".5" stop-color="#1a2260"/><stop offset="1" stop-color="#0a0c30"/></linearGradient>
<linearGradient id="tilt-ice" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#9fecff"/><stop offset="1" stop-color="#3fa8e8"/></linearGradient>
<radialGradient id="tilt-goal" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#7dffb8" stop-opacity=".9"/><stop offset="1" stop-color="#2fd98a" stop-opacity="0"/></radialGradient>
<radialGradient id="tilt-marble" cx="34%" cy="28%" r="80%"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#ffd9a8"/><stop offset=".75" stop-color="#ff7a4f"/><stop offset="1" stop-color="#8f1f3a"/></radialGradient>
<radialGradient id="tilt-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#bfe6ff" stop-opacity=".7"/><stop offset=".5" stop-color="#7fb8ff" stop-opacity=".2"/><stop offset="1" stop-color="#7fb8ff" stop-opacity="0"/></radialGradient>
<filter id="tilt-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="tilt-bg">
<rect width="300" height="400" fill="url(#tilt-sky)"/>
<g stroke="#ffd9c0" stroke-linecap="round">${repeat(18, () => { const l = rnd() * 40 + 12; return `<path d="M${(rnd() * 300).toFixed(0)},${(rnd() * 400).toFixed(0)} l${l.toFixed(0)},${(l * 0.55).toFixed(0)}" stroke-width="${(rnd() * 1.5 + 0.5).toFixed(1)}" opacity="${(rnd() * 0.16 + 0.04).toFixed(2)}"/>`; })}</g>
${repeat(36, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#ffeadc" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="tilt-mid">
<circle cx="150" cy="184" r="150" fill="url(#tilt-halo)"/>
<path d="${rect}" fill="#03020c" opacity=".75" filter="url(#tilt-blur)" transform="translate(0 46)"/>
<path d="${rect}" fill="#10143c" stroke="#10143c" stroke-width="10" stroke-linejoin="round" transform="translate(0 20)"/>
<path d="${rect}" fill="#1c2a6c" stroke="#1c2a6c" stroke-width="10" stroke-linejoin="round" transform="translate(0 10)"/>
<path d="${rect}" fill="url(#tilt-board)"/>
<g stroke="#8fa8ff" opacity=".16">${repeat(5, (i) => `<path d="M${p(-W + 28 * (i + 1), -H)} L${p(-W + 28 * (i + 1), H)}"/>`)}${repeat(6, (i) => `<path d="M${p(-W, -H + 30 * (i + 1))} L${p(W, -H + 30 * (i + 1))}"/>`)}</g>
${hole(-8, 66, 1, "#6f7ab8", 0)}${hole(56, -84, 3, "#8f9ad0", 0)}${hole(60, 62, 2, "#58ffb0", 1)}
</g>
<g id="tilt-hero">
<g fill="none" stroke-width="9" stroke-linejoin="round" stroke-linecap="round">${up(rect, 6)}</g>
<path d="M${p(-W, H, 10)} L${p(-W, -H, 10)} L${p(W, -H, 10)}" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8" transform="translate(0 -2)"/>
<g fill="none" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">${up(walls, 6)}</g>
<g fill="none" stroke-linecap="round"><path d="${tr}" stroke="#ff9a5a" stroke-width="20" opacity=".25"/><path d="${tr}" stroke="#ffd9a8" stroke-width="9" opacity=".5"/><path d="${tr}" stroke="#fff" stroke-width="2.4" opacity=".85"/></g>
<path d="M${mx.toFixed(1)},${my.toFixed(1)} Q${p(40, 10)} ${p(56, 50)}" fill="none" stroke="#fff" stroke-width="2.6" stroke-dasharray="1 8" stroke-linecap="round" opacity=".9"/>
<ellipse cx="${(mx + 7).toFixed(1)}" cy="${(my + 5).toFixed(1)}" rx="20" ry="10" fill="#02030c" opacity=".6"/>
<circle cx="${mx.toFixed(1)}" cy="${(my - 13).toFixed(1)}" r="19" fill="url(#tilt-marble)"/>
<path d="M${(mx - 14).toFixed(1)},${(my - 16).toFixed(1)} a15,15 0 0 1 13,-12" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".9"/>
<circle cx="${(mx - 6).toFixed(1)}" cy="${(my - 20).toFixed(1)}" r="4.4" fill="#fff"/>
<circle cx="${(mx + 7).toFixed(1)}" cy="${(my - 5).toFixed(1)}" r="5" fill="#ffd0a0" opacity=".5"/>
<g stroke="#fff" stroke-linecap="round" stroke-width="2" opacity=".85"><path d="M${p(W + 16, H - 30)} l12,8 M${p(W + 10, H - 4)} l14,10 M${p(-W - 14, -H + 20)} l-12,-8"/></g>
</g>`;
};
