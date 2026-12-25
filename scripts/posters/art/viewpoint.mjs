/** Viewpoint: a golden eye stares at a stack of cubes from the side, its gaze lighting the faces; the flat outline it sees floats above. */
export default ({ rnd, repeat }) => {
  const a = 40, ox = 184, oy = 158, f = (v) => v.toFixed(1);
  const p = (x, y, z = 0) => [ox + (x - y) * a * 0.866, oy + (x + y) * a * 0.5 - z * a];
  const P = (x, y, z = 0) => p(x, y, z).map(f).join(",");
  const q = (...pts) => `M${pts.map((t) => P(...t)).join(" L")}Z`;
  const H = [[2, 1], [3, 1]], list = [];
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) for (let z = 0; z < H[y][x]; z++) list.push([x, y, z]);
  list.sort((s, t) => s[0] + s[1] - (t[0] + t[1]) || s[2] - t[2]);
  const cube = ([x, y, z]) => `<path d="${q([x, y + 1, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x, y + 1, z + 1])}" fill="url(#viewpoint-l)"/><path d="${q([x + 1, y, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x + 1, y, z + 1])}" fill="url(#viewpoint-r)"/><path d="${q([x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1])}" fill="url(#viewpoint-t)"/>`;
  const E = p(1, 4.35, 0.75);
  const cells = [[0, 2], [1, 0], [1, 1], [1, 2]];
  return `<defs>
<radialGradient id="viewpoint-sky" cx="44%" cy="46%" r="85%"><stop offset="0" stop-color="#5a4a6a"/><stop offset=".45" stop-color="#241c33"/><stop offset="1" stop-color="#07050c"/></radialGradient>
<radialGradient id="viewpoint-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe08a" stop-opacity=".8"/><stop offset=".45" stop-color="#ffb02a" stop-opacity=".22"/><stop offset="1" stop-color="#ffb02a" stop-opacity="0"/></radialGradient>
<linearGradient id="viewpoint-beam" gradientUnits="userSpaceOnUse" x1="${f(E[0])}" y1="${f(E[1])}" x2="${f(E[0] + 140)}" y2="${f(E[1] - 90)}"><stop offset="0" stop-color="#fff0a8" stop-opacity=".75"/><stop offset="1" stop-color="#ffc24a" stop-opacity=".05"/></linearGradient>
<linearGradient id="viewpoint-l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6c9"/><stop offset=".5" stop-color="#ffc64a"/><stop offset="1" stop-color="#e8862a"/></linearGradient>
<linearGradient id="viewpoint-r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5a4a8a"/><stop offset="1" stop-color="#241a4a"/></linearGradient>
<linearGradient id="viewpoint-t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4eaff"/><stop offset="1" stop-color="#a99ad6"/></linearGradient>
<radialGradient id="viewpoint-iris" cx="42%" cy="38%" r="70%"><stop offset="0" stop-color="#fff6c4"/><stop offset=".5" stop-color="#ffb02a"/><stop offset="1" stop-color="#b8560f"/></radialGradient>
<filter id="viewpoint-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="viewpoint-bg">
<rect width="300" height="400" fill="url(#viewpoint-sky)"/>
<g stroke="#c9b8ff" stroke-width=".8" opacity=".11">${repeat(14, (i) => `<path d="M${P(i - 6, -6)} L${P(i - 6, 9)} M${P(-6, i - 6)} L${P(9, i - 6)}"/>`)}</g>
${repeat(28, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#efe6ff" opacity="${(rnd() * 0.4 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="viewpoint-mid">
<path d="${q([-0.4, -0.4], [2.4, -0.4], [2.4, 2.4], [-0.4, 2.4])}" fill="#030208" opacity=".7" filter="url(#viewpoint-blur)" transform="translate(6 14)"/>
<path d="${q([-0.4, -0.4], [2.4, -0.4], [2.4, 2.4], [-0.4, 2.4])}" fill="#1c1530" stroke="#b9a8f0" stroke-width="1.2" stroke-linejoin="round"/>
<g stroke="#b9a8f0" stroke-width=".8" opacity=".35"><path d="M${P(1, -0.4)} L${P(1, 2.4)} M${P(-0.4, 1)} L${P(2.4, 1)} M${P(0, -0.4)} L${P(0, 2.4)} M${P(2, -0.4)} L${P(2, 2.4)} M${P(-0.4, 0)} L${P(2.4, 0)} M${P(-0.4, 2)} L${P(2.4, 2)}"/></g>
<path d="M${f(E[0])},${f(E[1])} L${P(0, 2.4, 0)} L${P(2.4, 2.4, 0)}Z" fill="#ffc24a" opacity=".16"/>
<circle cx="${f(E[0])}" cy="${f(E[1])}" r="80" fill="url(#viewpoint-halo)"/>
</g>
<g id="viewpoint-hero">
<g stroke="#120c24" stroke-width="1" stroke-linejoin="round">${list.map(cube).join("")}</g>
<g stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"><path d="M${P(0.06, 2, 3)} L${P(0.94, 2, 3)} M${P(1.06, 2, 1)} L${P(1.94, 2, 1)} M${P(0.03, 2, 2.94)} L${P(0.03, 2, 0.1)}"/></g>
<path d="M${f(E[0])},${f(E[1])} L${P(0, 2, 3)} L${P(2, 2, 0)}Z" fill="url(#viewpoint-beam)" opacity=".55"/>
<g stroke="#fff3c4" stroke-width="1.4" stroke-dasharray="2 6" stroke-linecap="round" opacity=".85"><path d="M${f(E[0])},${f(E[1])} L${P(0, 2, 3)} M${f(E[0])},${f(E[1])} L${P(2, 2, 0)} M${f(E[0])},${f(E[1])} L${P(2, 2, 1)}"/></g>
<g transform="translate(${f(E[0])} ${f(E[1])}) rotate(-24)">
<path d="M-40,0 Q0,-36 40,0 Q0,36 -40,0Z" fill="#0d0816" opacity=".5" transform="translate(4 7)"/>
<path d="M-40,0 Q0,-36 40,0 Q0,36 -40,0Z" fill="#fffaf0" stroke="#ffd24a" stroke-width="3" stroke-linejoin="round"/>
<circle cx="6" r="17.5" fill="url(#viewpoint-iris)" stroke="#7a3408" stroke-width="1.2"/><circle cx="8" r="8" fill="#150a1f"/><circle cx="2" cy="-6" r="4" fill="#fff"/>
<path d="M-36,-6 Q0,-38 36,-6" fill="none" stroke="#fff" stroke-width="1.4" opacity=".8"/>
<g stroke="#ffd24a" stroke-width="2.6" stroke-linecap="round"><path d="M-22,-24 l-5,-9 M-2,-29 l-1,-11 M18,-25 l5,-10"/></g>
</g>
<g transform="translate(26 40) rotate(-6 36 44)"><rect x="4" y="6" width="72" height="84" rx="12" fill="#030208" opacity=".5"/><rect width="72" height="84" rx="12" fill="#1c1530" stroke="#ffd24a" stroke-width="1.6"/>
<g fill="url(#viewpoint-l)" stroke="#fff6c9" stroke-width="1">${cells.map(([x, y]) => `<rect x="${15 + x * 21}" y="${10 + y * 21}" width="20" height="20" rx="3"/>`).join("")}</g>
<path d="M9,76 H63" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></g>
<g fill="#ffe08a">${repeat(4, (i) => `<circle cx="${f(74 + i * 2)}" cy="${f(150 + i * 16)}" r="${f(2 + i * 0.5)}" opacity="${f(0.9 - i * 0.12)}"/>`)}</g>
${repeat(9, () => `<circle cx="${(30 + rnd() * 240).toFixed(0)}" cy="${(40 + rnd() * 240).toFixed(0)}" r="${(rnd() * 1.7 + 0.6).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.5 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
