/** Retrace: a line of light snaking from dot to dot, its tail already dissolving behind the bright head. */
export default ({ rnd, repeat }) => {
  const P = (cx, cy) => [57 + cx * 62, 76 + cy * 62];
  const route = [[1, 0], [0, 0], [0, 1], [0, 2], [0, 3], [1, 3], [2, 3], [3, 3], [3, 2], [3, 1], [2, 1], [2, 2]].map(([a, b]) => P(a, b));
  const on = new Set(route.map(([x, y]) => `${x},${y}`));
  const d = route.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join(" ");
  const seg = repeat(route.length - 1, (i) => { const [a, b] = route[i], [e, f] = route[i + 1], t = (i + 1) / (route.length - 1); return `<path d="M${a},${b} L${e},${f}" stroke-width="${(3 + t * 5).toFixed(1)}" opacity="${(0.3 + t * 0.7).toFixed(2)}"/>`; });
  const [hx, hy] = route[route.length - 1], [sx, sy] = route[0];
  const dots = []; for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) dots.push(P(k, r));
  return `<defs>
<radialGradient id="retrace-sky" cx="60%" cy="24%" r="100%"><stop offset="0" stop-color="#4a1c8a"/><stop offset=".42" stop-color="#1c0c4a"/><stop offset="1" stop-color="#05030f"/></radialGradient>
<radialGradient id="retrace-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff1c2" stop-opacity=".95"/><stop offset=".3" stop-color="#ff7ab8" stop-opacity=".5"/><stop offset="1" stop-color="#ff4fa0" stop-opacity="0"/></radialGradient>
<linearGradient id="retrace-line" gradientUnits="userSpaceOnUse" x1="57" y1="262" x2="243" y2="76"><stop offset="0" stop-color="#7a5cff"/><stop offset=".5" stop-color="#ff4fa8"/><stop offset="1" stop-color="#ffc24a"/></linearGradient>
<radialGradient id="retrace-dot" cx="35%" cy="28%" r="80%"><stop offset="0" stop-color="#b9a8ff"/><stop offset=".55" stop-color="#4a3aa8"/><stop offset="1" stop-color="#181046"/></radialGradient>
<radialGradient id="retrace-lit" cx="35%" cy="28%" r="80%"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#ffd0e6"/><stop offset="1" stop-color="#ff5aa8"/></radialGradient>
<filter id="retrace-blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<g id="retrace-bg">
<rect width="300" height="400" fill="url(#retrace-sky)"/>
<g fill="none" stroke="#c9a8ff" opacity=".1">${repeat(8, (i) => `<circle cx="${hx}" cy="${hy}" r="${36 + i * 36}"/>`)}</g>
<g stroke="#c9a8ff" opacity=".07">${repeat(6, (i) => `<path d="M${-5 + i * 62},0 V400 M0,${-10 + i * 62} H300"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#f0e0ff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="retrace-mid">
<ellipse cx="150" cy="338" rx="120" ry="14" fill="#020108" opacity=".6"/>
<rect x="24" y="44" width="252" height="252" rx="30" fill="#0b0626" opacity=".55" stroke="#8d6cff" stroke-opacity=".35" stroke-width="1.5"/>
<path d="M36,80 a26,26 0 0 1 24,-28 h120" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".3"/>
${dots.filter(([x, y]) => !on.has(`${x},${y}`)).map(([x, y]) => `<circle cx="${x + 2}" cy="${y + 4}" r="9" fill="#020108" opacity=".6"/><circle cx="${x}" cy="${y}" r="9" fill="url(#retrace-dot)"/><circle cx="${x - 3}" cy="${y - 3}" r="2" fill="#fff" opacity=".6"/>`).join("")}
</g>
<g id="retrace-hero">
<path d="${d}" fill="none" stroke="#ff4fa8" stroke-width="20" stroke-linecap="round" stroke-linejoin="round" opacity=".5" filter="url(#retrace-blur)"/>
<g fill="none" stroke="url(#retrace-line)" stroke-linecap="round">${seg}</g>
<path d="M${route.slice(6).map(([x, y]) => `${x},${y}`).join(" L")}" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>
${route.map(([x, y], i) => { const t = i / (route.length - 1); return `<circle cx="${x}" cy="${y}" r="${(8 + t * 4).toFixed(1)}" fill="url(#retrace-lit)" opacity="${(0.35 + t * 0.65).toFixed(2)}"/><circle cx="${x - 3}" cy="${y - 3}" r="2.4" fill="#fff" opacity="${(0.3 + t * 0.6).toFixed(2)}"/>`; }).join("")}
<circle cx="${sx}" cy="${sy}" r="17" fill="none" stroke="#9d86ff" stroke-width="2" stroke-dasharray="4 4" opacity=".8"/>
<g fill="#b9a8ff">${repeat(16, () => `<circle cx="${(sx - 70 + rnd() * 100).toFixed(0)}" cy="${(sy - 26 + rnd() * 90).toFixed(0)}" r="${(rnd() * 2.2 + 0.6).toFixed(1)}" opacity="${(rnd() * 0.6 + 0.2).toFixed(2)}"/>`)}</g>
<circle cx="${hx}" cy="${hy}" r="52" fill="url(#retrace-halo)"/>
<circle cx="${hx}" cy="${hy}" r="15" fill="#fff6d6"/><circle cx="${hx}" cy="${hy}" r="21" fill="none" stroke="#ffe9a8" stroke-width="2" opacity=".8"/>
<g stroke="#fff3c9" stroke-linecap="round" stroke-width="2.4">${repeat(8, (i) => { const a = (i * 45 + 20) * Math.PI / 180; return `<path d="M${(hx + Math.cos(a) * 28).toFixed(1)},${(hy + Math.sin(a) * 28).toFixed(1)} L${(hx + Math.cos(a) * (36 + (i % 2) * 7)).toFixed(1)},${(hy + Math.sin(a) * (36 + (i % 2) * 7)).toFixed(1)}" opacity="${i % 2 ? 0.9 : 0.5}"/>`; })}</g>
</g>`;
};
