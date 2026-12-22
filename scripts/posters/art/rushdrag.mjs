/** Rush or Drag: a snare caught mid-stroke while the beat marks behind it crowd closer and closer together. */
export default ({ rnd, repeat }) => {
  const beats = []; let x = 14, gap = 46; while (x < 296) { beats.push(x); x += gap; gap *= 0.84; }
  const stick = (tf, o, id) => `<g transform="${tf}" opacity="${o}"><path d="M0,-5 L132,-3 a7,6 0 1 1 0,6 L0,5 a5,5 0 0 1 0,-10 Z" fill="${id ? "url(#rushdrag-stick)" : "#ffe6b0"}" ${id ? 'stroke="#fff7e0" stroke-width="1"' : ""}/>${id ? '<path d="M6,-2.500 H120" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".9"/>' : ""}</g>`;
  return `<defs>
<radialGradient id="rushdrag-sky" cx="50%" cy="46%" r="88%"><stop offset="0" stop-color="#e0306a"/><stop offset=".42" stop-color="#8a1470"/><stop offset=".78" stop-color="#340c5c"/><stop offset="1" stop-color="#0c0420"/></radialGradient>
<radialGradient id="rushdrag-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity=".8"/><stop offset=".4" stop-color="#7df9ff" stop-opacity=".35"/><stop offset="1" stop-color="#7df9ff" stop-opacity="0"/></radialGradient>
<linearGradient id="rushdrag-shell" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0f6f98"/><stop offset=".22" stop-color="#9ffcff"/><stop offset=".45" stop-color="#27b9d6"/><stop offset="1" stop-color="#0a2a5c"/></linearGradient>
<linearGradient id="rushdrag-rim" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b8c4e8"/><stop offset=".25" stop-color="#ffffff"/><stop offset=".6" stop-color="#8f9ad0"/><stop offset="1" stop-color="#2a2a6a"/></linearGradient>
<radialGradient id="rushdrag-head" cx="40%" cy="38%" r="75%"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#eadcff"/><stop offset="1" stop-color="#a890e0"/></radialGradient>
<linearGradient id="rushdrag-stick" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff4d0"/><stop offset="1" stop-color="#e09a4a"/></linearGradient>
<linearGradient id="rushdrag-bar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<filter id="rushdrag-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="rushdrag-bg">
<rect width="300" height="400" fill="url(#rushdrag-sky)"/>
${beats.map((b, i) => `<rect x="${b.toFixed(1)}" y="${(20 + i * 3).toFixed(0)}" width="${Math.max(2, 6 - i * 0.3).toFixed(1)}" height="${(330 - i * 6).toFixed(0)}" rx="2" fill="url(#rushdrag-bar)" opacity="${(0.14 + i * 0.022).toFixed(2)}"/>`).join("")}
<g stroke="#ffd0e6" stroke-linecap="round">${repeat(16, (i) => `<path d="M${(rnd() * 200).toFixed(0)},${(30 + i * 20 + rnd() * 8).toFixed(0)} h${(40 + rnd() * 110).toFixed(0)}" stroke-width="${(rnd() * 1.8 + 0.5).toFixed(1)}" opacity="${(rnd() * 0.16 + 0.06).toFixed(2)}"/>`)}</g>
${repeat(24, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#ffe1f1" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="rushdrag-mid">
<circle cx="150" cy="170" r="150" fill="url(#rushdrag-halo)" opacity=".7"/>
<ellipse cx="154" cy="318" rx="128" ry="17" fill="#05010c" opacity=".65"/>
<g fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round">${repeat(3, (i) => `<path d="M${236 + i * 17},${120} l14,16 l-14,16" stroke-width="${5 - i}" opacity="${0.95 - i * 0.28}"/>`)}</g>
</g>
<g id="rushdrag-hero">
<path d="M46,186 v76 a104,40 0 0 0 208,0 v-76 Z" fill="url(#rushdrag-shell)"/>
<path d="M46,256 a104,40 0 0 0 208,0 v10 a104,40 0 0 1 -208,0 Z" fill="url(#rushdrag-rim)"/>
<g stroke="#fff" stroke-width="1" opacity=".3">${repeat(9, (i) => `<path d="M${58 + i * 23},${216 + Math.sin((i / 8) * Math.PI) * 14} v44"/>`)}</g>
${[62, 104, 150, 196, 238].map((lx, i) => { const y = 204 + Math.sin(((lx - 46) / 208) * Math.PI) * 36; return `<rect x="${lx - 5}" y="${y.toFixed(0)}" width="10" height="54" rx="4" fill="url(#rushdrag-rim)" stroke="#1a1a5a" stroke-width=".8"/><circle cx="${lx}" cy="${(y + 8).toFixed(0)}" r="2.4" fill="#2a2a6a"/>`; }).join("")}
<path d="M46,180 v12 a104,40 0 0 0 208,0 v-12 Z" fill="url(#rushdrag-rim)"/>
<ellipse cx="150" cy="180" rx="104" ry="40" fill="url(#rushdrag-rim)"/><ellipse cx="150" cy="180" rx="95" ry="35" fill="url(#rushdrag-head)"/>
<path d="M62,170 a95,35 0 0 1 96,-24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>
<ellipse cx="128" cy="182" rx="34" ry="12" fill="#7df9ff" opacity=".8" filter="url(#rushdrag-blur)"/>
<g fill="none" stroke="#1cb0d0">${repeat(3, (i) => `<ellipse cx="128" cy="182" rx="${14 + i * 15}" ry="${5 + i * 5.4}" stroke-width="${2.6 - i * 0.7}" opacity="${0.9 - i * 0.25}"/>`)}</g>
<ellipse cx="190" cy="196" rx="30" ry="6" fill="#3a1a70" opacity=".3"/>
${stick("translate(256 96) rotate(142)", 0.12, 0)}${stick("translate(262 122) rotate(150)", 0.22, 0)}
${stick("translate(44 52) rotate(-6)", 0.1, 0)}${stick("translate(40 70) rotate(3)", 0.2, 0)}
${stick("translate(262 150) rotate(162)", 1, 1)}
${stick("translate(36 92) rotate(13)", 1, 1)}
<g stroke="#fff" stroke-linecap="round">${repeat(9, (i) => { const a = Math.PI * (1.08 + i * 0.105), r1 = 34 + (i % 2) * 12; return `<path d="M${(128 + Math.cos(a) * 20).toFixed(1)},${(180 + Math.sin(a) * 14).toFixed(1)} L${(128 + Math.cos(a) * r1).toFixed(1)},${(180 + Math.sin(a) * r1 * 0.8).toFixed(1)}" stroke-width="${i % 2 ? 2.8 : 2}" opacity="${i % 2 ? 0.95 : 0.6}"/>`; })}</g>
</g>`;
};
