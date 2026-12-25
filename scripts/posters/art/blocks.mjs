/** Blocks: an isometric stack of glassy cubes on a lit grid floor, one last gold cube dropping in. How many? */
export default ({ rnd, repeat }) => {
  const a = 34, hh = 37, ox = 150, oy = 190;
  const P = (x, y, z) => `${(ox + (x - y) * a).toFixed(1)},${(oy + (x + y) * a * 0.5 - z * hh).toFixed(1)}`;
  const cube = (x, y, z, k = "") => `<path d="M${P(x, y + 1, z)} L${P(x + 1, y + 1, z)} L${P(x + 1, y + 1, z + 1)} L${P(x, y + 1, z + 1)}Z" fill="url(#blocks-l${k})" stroke="#0a3c4a"/>
<path d="M${P(x + 1, y, z)} L${P(x + 1, y + 1, z)} L${P(x + 1, y + 1, z + 1)} L${P(x + 1, y, z + 1)}Z" fill="url(#blocks-r${k})" stroke="#062a36"/>
<path d="M${P(x, y, z + 1)} L${P(x + 1, y, z + 1)} L${P(x + 1, y + 1, z + 1)} L${P(x, y + 1, z + 1)}Z" fill="url(#blocks-t${k})" stroke="${k ? "#fff6cf" : "#eaffff"}"/>
<path d="M${P(x + 0.12, y + 0.94, z + 0.9)} L${P(x + 0.12, y + 0.94, z + 0.2)}" stroke="#fff" stroke-width="1.6" opacity=".45"/>`;
  const H = [[3, 2, 1], [2, 1, 1], [1, 1, 0]];
  const list = [];
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) for (let z = 0; z < H[y][x]; z++) list.push([x, y, z]);
  list.sort((p, q) => p[0] + p[1] - (q[0] + q[1]) || p[2] - q[2]);
  const g = (id, c, x2, y2) => `<linearGradient id="blocks-${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${c.map((s, i) => `<stop offset="${i / (c.length - 1)}" stop-color="${s}"/>`).join("")}</linearGradient>`;
  return `<defs>
<radialGradient id="blocks-sky" cx="50%" cy="40%" r="85%"><stop offset="0" stop-color="#1f8fa6"/><stop offset=".45" stop-color="#0b4257"/><stop offset="1" stop-color="#03121c"/></radialGradient>
<radialGradient id="blocks-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#9ff6ff" stop-opacity=".6"/><stop offset=".55" stop-color="#46d6e8" stop-opacity=".14"/><stop offset="1" stop-color="#46d6e8" stop-opacity="0"/></radialGradient>
<radialGradient id="blocks-floor" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#2bb6c9" stop-opacity=".55"/><stop offset="1" stop-color="#0c4a5c" stop-opacity="0"/></radialGradient>
${g("t", ["#ffffff", "#b9f6fb", "#6fdfe9"], 1, 1)}${g("l", ["#7fe4ee", "#2a9fb4", "#167088"], 0.3, 1)}${g("r", ["#2c93a8", "#125a70", "#0b3d50"], 0.3, 1)}
${g("tg", ["#fffbe0", "#ffe38a", "#ffc24a"], 1, 1)}${g("lg", ["#ffd166", "#f09a2e", "#c96a1c"], 0.3, 1)}${g("rg", ["#e08a2a", "#a8501a", "#7a3414"], 0.3, 1)}
<linearGradient id="blocks-trail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe08a" stop-opacity="0"/><stop offset="1" stop-color="#ffe9a8" stop-opacity=".75"/></linearGradient>
<filter id="blocks-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="blocks-bg">
<rect width="300" height="400" fill="url(#blocks-sky)"/>
<g stroke="#9cecf6" stroke-width=".8" opacity=".14">${repeat(15, (i) => `<path d="M${P(i - 6, -6, 0)} L${P(i - 6, 9, 0)} M${P(-6, i - 6, 0)} L${P(9, i - 6, 0)}"/>`)}</g>
${repeat(22, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#d6fbff" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="blocks-mid">
<ellipse cx="150" cy="170" rx="150" ry="150" fill="url(#blocks-halo)"/>
<path d="M${P(-0.25, -0.25, 0)} L${P(3.25, -0.25, 0)} L${P(3.25, 3.25, 0)} L${P(-0.25, 3.25, 0)}Z" fill="#031821" opacity=".7" filter="url(#blocks-blur)" transform="translate(8 14)"/>
<path d="M${P(-0.2, -0.2, 0)} L${P(3.2, -0.2, 0)} L${P(3.2, 3.2, 0)} L${P(-0.2, 3.2, 0)}Z" fill="#0a3a4a" stroke="#7fe9f5" stroke-width="1.2" stroke-linejoin="round"/>
<path d="M${P(-0.2, 3.2, 0)} L${P(3.2, 3.2, 0)} L${P(3.2, 3.2, -0.22)} L${P(-0.2, 3.2, -0.22)}Z" fill="#0c5266"/><path d="M${P(3.2, -0.2, 0)} L${P(3.2, 3.2, 0)} L${P(3.2, 3.2, -0.22)} L${P(3.2, -0.2, -0.22)}Z" fill="#062c3a"/>
<path d="M${P(-0.2, -0.2, 0)} L${P(3.2, -0.2, 0)} L${P(3.2, 3.2, 0)} L${P(-0.2, 3.2, 0)}Z" fill="url(#blocks-floor)"/>
<g stroke="#8ff0fa" stroke-width=".9" opacity=".4">${repeat(4, (i) => `<path d="M${P(i, 0, 0)} L${P(i, 3, 0)} M${P(0, i, 0)} L${P(3, i, 0)}"/>`)}</g>
</g>
<g id="blocks-hero">
<g stroke-linejoin="round" stroke-linecap="round">${list.map((c) => cube(c[0], c[1], c[2])).join("")}
<path d="M${P(2, 0, 4.9)} L${P(3, 0, 4.9)} L${P(3, 0, 2.4)} L${P(3, 1, 2.4)} L${P(2, 1, 2.4)} L${P(2, 1, 4.9)}Z" fill="url(#blocks-trail)" opacity=".5"/>
<g stroke="#fff3c4" stroke-linecap="round" stroke-width="1.6">${repeat(5, (i) => `<path d="M${P(2.1 + i * 0.2, 0.5, 4.6 - (i % 2) * 0.5)} L${P(2.1 + i * 0.2, 0.5, 3.3)}" opacity="${0.35 + (i % 2) * 0.3}"/>`)}</g>
<path d="M${P(2, 0, 1)} L${P(3, 0, 1)} L${P(3, 1, 1)} L${P(2, 1, 1)}Z" fill="#ffd166" opacity=".45"/>
${cube(2, 0, 1.45, "g")}</g>
<g transform="translate(150 44)"><rect x="-37" y="-17" width="74" height="34" rx="17" fill="#04202b" stroke="#8ff0fa" stroke-width="1.2" opacity=".92"/><text y="8" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="22" fill="#eaffff">12?</text></g>
${repeat(9, () => `<circle cx="${(40 + rnd() * 220).toFixed(0)}" cy="${(60 + rnd() * 230).toFixed(0)}" r="${(rnd() * 1.8 + 0.8).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.5 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
