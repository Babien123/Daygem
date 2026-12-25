/** Liars: three figures each making a claim; the spotlight catches the masked one in the middle. */
export default ({ rnd, repeat }) => {
  const bust = (x, y, r, w, g, edge) => { const t = y + r * 1.12; return `<path d="M${x - w},400 V${t + w * 0.75} C${x - w},${t + w * 0.1} ${x - w * 0.5},${t} ${x},${t} C${x + w * 0.5},${t} ${x + w},${t + w * 0.1} ${x + w},${t + w * 0.75} V400Z" fill="url(#liars-${g})" stroke="${edge}" stroke-width="1.6"/><ellipse cx="${x + 2}" cy="${t + 3}" rx="${r * 0.8}" ry="${r * 0.22}" fill="#0a0414" opacity=".35"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#liars-${g})" stroke="${edge}" stroke-width="1.6"/><ellipse cx="${x - r * 0.36}" cy="${y - r * 0.5}" rx="${(r * 0.32).toFixed(1)}" ry="${(r * 0.17).toFixed(1)}" fill="#fff" opacity=".7" transform="rotate(-30 ${x - r * 0.36} ${y - r * 0.5})"/>`; };
  const bubble = (x, y, w, h, fill, bar, tail) => `<rect x="${x - w / 2 + 3}" y="${y + 5}" width="${w}" height="${h}" rx="${h * 0.32}" fill="#05030c" opacity=".45"/><path d="M${x + tail - 8},${y + h - 2} l5,15 l11,-15Z" fill="${fill}"/><rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" rx="${h * 0.32}" fill="${fill}"/><rect x="${x - w / 2 + 1}" y="${y + 1}" width="${w - 2}" height="${h - 2}" rx="${h * 0.3}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.4"/><g fill="${bar}"><rect x="${x - w * 0.34}" y="${y + h * 0.26}" width="${w * 0.68}" height="${h * 0.15}" rx="${h * 0.075}"/><rect x="${x - w * 0.34}" y="${y + h * 0.56}" width="${w * 0.42}" height="${h * 0.15}" rx="${h * 0.075}"/></g>`;
  return `<defs>
<radialGradient id="liars-sky" cx="50%" cy="30%" r="95%"><stop offset="0" stop-color="#5a3a8a"/><stop offset=".45" stop-color="#231742"/><stop offset="1" stop-color="#07040f"/></radialGradient>
<linearGradient id="liars-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb0a8" stop-opacity=".0"/><stop offset=".5" stop-color="#ff7a70" stop-opacity=".4"/><stop offset="1" stop-color="#ff5a5f" stop-opacity=".1"/></linearGradient>
<radialGradient id="liars-good" cx="34%" cy="24%" r="95%"><stop offset="0" stop-color="#c9fff0"/><stop offset=".4" stop-color="#3fc9a4"/><stop offset="1" stop-color="#0c4a52"/></radialGradient>
<radialGradient id="liars-bad" cx="34%" cy="20%" r="95%"><stop offset="0" stop-color="#fff0e0"/><stop offset=".35" stop-color="#ff8a6a"/><stop offset=".8" stop-color="#c22a4a"/><stop offset="1" stop-color="#5a0c30"/></radialGradient>
<linearGradient id="liars-mask" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a2a5c"/><stop offset="1" stop-color="#0a0616"/></linearGradient>
<radialGradient id="liars-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd0b0" stop-opacity=".8"/><stop offset=".45" stop-color="#ff5a5f" stop-opacity=".3"/><stop offset="1" stop-color="#ff5a5f" stop-opacity="0"/></radialGradient>
<filter id="liars-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<g id="liars-bg">
<rect width="300" height="400" fill="url(#liars-sky)"/>
<path d="M112,-10 H188 L262,400 H38Z" fill="url(#liars-beam)"/>
<path d="M136,-10 H164 L206,400 H94Z" fill="#fff0e0" opacity=".06"/>
<g fill="none" stroke="#d0b8ff" stroke-width="1">${repeat(6, (i) => `<ellipse cx="150" cy="330" rx="${60 + i * 40}" ry="${14 + i * 9}" opacity="${(0.16 - i * 0.02).toFixed(2)}"/>`)}</g>
${repeat(34, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#f1e6ff" opacity="${(rnd() * 0.45 + 0.08).toFixed(2)}"/>`)}
</g>
<g id="liars-mid">
<circle cx="150" cy="190" r="130" fill="url(#liars-halo)" opacity=".7"/>
${bust(56, 204, 27, 46, "good", "#b9ffe6")}${bust(244, 204, 27, 46, "good", "#b9ffe6")}
${bubble(58, 112, 74, 46, "#e9fff6", "#3fb894", -6)}${bubble(242, 120, 74, 46, "#e9fff6", "#3fb894", 2)}
</g>
<g id="liars-hero">
<ellipse cx="150" cy="300" rx="84" ry="16" fill="#05030c" opacity=".5" filter="url(#liars-blur)"/>
${bust(150, 166, 44, 84, "bad", "#ffd9c0")}
<g transform="translate(150 166) scale(1.14) translate(-150 -172)"><path d="M107,164 Q150,150 193,164 L190,184 Q170,192 157,180 Q150,174 143,180 Q130,192 110,184Z" fill="url(#liars-mask)" stroke="#ff9a8a" stroke-width="1.4"/>
<ellipse cx="130" cy="173" rx="9" ry="5" fill="#fff6e6"/><ellipse cx="170" cy="173" rx="9" ry="5" fill="#fff6e6"/>
<circle cx="133" cy="173" r="3.4" fill="#12081c"/><circle cx="173" cy="173" r="3.400" fill="#12081c"/>
<path d="M109,165 Q150,152 191,165" fill="none" stroke="#fff" stroke-width="1.2" opacity=".5"/></g>
<g transform="rotate(-5 150 70)">${bubble(150, 30, 108, 62, "#ff5a5f", "#ffe3d6", 0)}
<path d="M176,36 l-9,22 l12,4 l-10,22 l8,5 l-5,11" fill="none" stroke="#7a0c2c" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" opacity=".85"/></g>
${repeat(12, () => `<circle cx="${(60 + rnd() * 180).toFixed(0)}" cy="${(30 + rnd() * 240).toFixed(0)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#ffe3d6" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
