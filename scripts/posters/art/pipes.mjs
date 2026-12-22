/** Pipes: a tilted board of pipe tiles, glowing water racing from the source, one tile caught mid-turn. */
export default ({ rnd, repeat }) => {
  const T = 50, M = "matrix(.92 -.18 .3 .82 28 104)";
  const E = [[0, 0, 1, 0], [1, 0, 2, 0], [2, 0, 2, 1], [2, 1, 3, 1], [3, 1, 3, 0], [0, 0, 0, 1], [0, 1, 0, 2], [0, 2, 1, 2], [1, 2, 1, 1], [1, 2, 1, 3], [1, 3, 0, 3], [2, 1, 2, 2], [3, 2, 3, 3], [3, 3, 2, 3]];
  const c = (v) => v * T + T / 2;
  const seg = (e) => `M${c(e[0])},${c(e[1])} L${c(e[2])},${c(e[3])}`;
  const dry = (e) => e[1] >= 2 && e[0] >= 2 && e[2] >= 2 && e[3] >= 2;
  const wet = E.filter((e) => !dry(e)).map(seg).join(""), off = E.filter(dry).map(seg).join("");
  const outs = [[3, 0, 1], [1, 1, 1], [0, 3, 1], [2, 3, 0]];
  const board = (fill, extra = "") => repeat(16, (i) => i === 10 ? "" : `<rect x="${(i % 4) * T + 2}" y="${Math.floor(i / 4) * T + 2}" width="${T - 4}" height="${T - 4}" rx="7" fill="${fill}" ${extra}/>`);
  return `<defs>
<radialGradient id="pipes-sky" cx="50%" cy="42%" r="85%"><stop offset="0" stop-color="#2a6ae0"/><stop offset=".45" stop-color="#12308f"/><stop offset="1" stop-color="#040a2c"/></radialGradient>
<radialGradient id="pipes-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#8ffbff" stop-opacity=".7"/><stop offset=".5" stop-color="#3fd9f2" stop-opacity=".16"/><stop offset="1" stop-color="#3fd9f2" stop-opacity="0"/></radialGradient>
<linearGradient id="pipes-tile" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#31449a"/><stop offset="1" stop-color="#141c52"/></linearGradient>
<linearGradient id="pipes-water" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="200" y2="200"><stop offset="0" stop-color="#eaffff"/><stop offset=".4" stop-color="#5ff2ff"/><stop offset="1" stop-color="#18b4e8"/></linearGradient>
<radialGradient id="pipes-src" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#8ffbff"/><stop offset="1" stop-color="#1aa0d8"/></radialGradient>
<filter id="pipes-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="pipes-bg">
<rect width="300" height="400" fill="url(#pipes-sky)"/>
<g fill="none" stroke="#9fd0ff" opacity=".13">${repeat(7, (i) => `<ellipse cx="74" cy="124" rx="${50 + i * 44}" ry="${40 + i * 36}" stroke-width="${i < 2 ? 1.4 : 0.9}"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#d9f4ff" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="pipes-mid">
<circle cx="80" cy="128" r="120" fill="url(#pipes-halo)"/>
<g transform="${M}"><rect x="-8" y="-8" width="216" height="216" rx="16" fill="#01030f" opacity=".7" filter="url(#pipes-blur)" transform="translate(10 22)"/></g>
<g transform="translate(0 12)"><g transform="${M}"><rect x="-8" y="-8" width="216" height="216" rx="16" fill="#0a1040"/></g></g>
<g transform="${M}"><rect x="-8" y="-8" width="216" height="216" rx="16" fill="#0c1450" stroke="#8fc8ff" stroke-width="1.4"/>
<rect x="${2 * T + 4}" y="${2 * T + 4}" width="${T - 8}" height="${T - 8}" rx="6" fill="#050a2a"/></g>
</g>
<g id="pipes-hero">
<g transform="${M}">
${board("url(#pipes-tile)", 'stroke="#6f8ae8" stroke-width="1"')}
<g fill="none" stroke-linecap="round" stroke-linejoin="round">
<path d="${wet}${off}" stroke="#040828" stroke-width="22"/>
<path d="${off}" stroke="#5a66a8" stroke-width="15"/><path d="${off}" stroke="#2a3270" stroke-width="8"/>
<path d="${wet}" stroke="#5ff2ff" stroke-width="30" opacity=".16"/>
<path d="${wet}" stroke="#0f7fc0" stroke-width="16"/>
<path d="${wet}" stroke="url(#pipes-water)" stroke-width="10"/>
<path d="${wet}" stroke="#fff" stroke-width="2.4" stroke-dasharray="14 12" opacity=".85" transform="translate(-2 -2)"/>
</g>
${outs.map(([x, y, on]) => `<circle cx="${c(x)}" cy="${c(y)}" r="${on ? 19 : 0}" fill="#8ffbff" opacity=".3"/><circle cx="${c(x)}" cy="${c(y)}" r="12.5" fill="${on ? "#eaffff" : "#1a2260"}" stroke="${on ? "#5ff2ff" : "#5a66a8"}" stroke-width="4"/>`).join("")}
<circle cx="25" cy="25" r="34" fill="#8ffbff" opacity=".28"/><circle cx="25" cy="25" r="17" fill="url(#pipes-src)" stroke="#fff" stroke-width="2"/>
<g transform="translate(${c(2)} ${c(2)})"><g transform="translate(-6 -17) rotate(38)"><rect x="-23" y="-17" width="46" height="46" rx="7" fill="#070c34"/><rect x="-23" y="-23" width="46" height="46" rx="7" fill="url(#pipes-tile)" stroke="#fff" stroke-width="1.6"/>
<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M0,-25 V0 H25" stroke="#040828" stroke-width="22"/><path d="M0,-25 V0 H25" stroke="#ffb24d" stroke-width="15"/><path d="M0,-25 V0 H25" stroke="#fff0c0" stroke-width="7"/></g></g></g>
</g>
<g transform="translate(182 196)"><g fill="none" stroke="#fff3c9" stroke-width="2.6" stroke-linecap="round"><path d="M-42,-12 A44,44 0 0 1 -8,-43"/><path d="M40,16 A44,44 0 0 1 6,45" opacity=".6"/></g><path d="M2,-45 L-11,-51 L-9,-35Z" fill="#fff3c9"/></g>
<g transform="translate(166 168)" fill="#bffcff">${repeat(9, () => { const t = rnd() * 3.6 - 0.3, l = 8 + rnd() * 22; return `<circle cx="${(Math.cos(t) * l).toFixed(1)}" cy="${(Math.sin(t) * l * 0.8).toFixed(1)}" r="${(rnd() * 2.4 + 1).toFixed(1)}" opacity="${(rnd() * 0.5 + 0.45).toFixed(2)}"/>`; })}</g>
${repeat(9, () => `<circle cx="${(30 + rnd() * 240).toFixed(0)}" cy="${(40 + rnd() * 250).toFixed(0)}" r="${(rnd() * 1.7 + 0.6).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.5 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
