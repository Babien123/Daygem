/** Bisect: a guitar silhouette split clean in two by one white-hot straight cut, the halves drifting apart. */
export default ({ rnd, repeat }) => {
  const c = [134, 214], ang = (-20 * Math.PI) / 180;
  const d = [Math.cos(ang), Math.sin(ang)], n = [-d[1], d[0]];
  const f = (v) => v.toFixed(1);
  const at = (t, o = 0) => `${f(c[0] + d[0] * t + n[0] * o)},${f(c[1] + d[1] * t + n[1] * o)}`;
  const half = (s) => `M${at(-400)} L${at(400)} L${at(400, 600 * s)} L${at(-400, 600 * s)}Z`;
  const T = `translate(150 182) rotate(24) scale(3.1) translate(-50 -46)`;
  const body = `M46,14 L45,3 Q50,1 55,3 L54,14 L52.6,14 L52.6,34.5 Q64,37 64,47 Q64,52 60,56 Q69,62 69,72 Q69,89 50,89 Q31,89 31,72 Q31,62 40,56 Q36,52 36,47 Q36,37 47.4,34.5 L47.4,14Z`;
  const piece = (s, off, rot) => `<g transform="translate(${f(n[0] * off * s)} ${f(n[1] * off * s)}) rotate(${rot} ${c[0]} ${c[1]})">
<g clip-path="url(#bisect-h${s > 0 ? 1 : 0})"><use href="#bisect-g"/></g>
<path d="M${at(-74)} L${at(64)}" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".95" clip-path="url(#bisect-gc)"/></g>`;
  return `<defs>
<radialGradient id="bisect-sky" cx="46%" cy="42%" r="85%"><stop offset="0" stop-color="#4a3fd0"/><stop offset=".45" stop-color="#21186e"/><stop offset="1" stop-color="#070420"/></radialGradient>
<radialGradient id="bisect-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd27a" stop-opacity=".6"/><stop offset=".5" stop-color="#ff9a4a" stop-opacity=".16"/><stop offset="1" stop-color="#ff9a4a" stop-opacity="0"/></radialGradient>
<linearGradient id="bisect-wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1b5"/><stop offset=".4" stop-color="#ffab45"/><stop offset="1" stop-color="#d9482f"/></linearGradient>
<linearGradient id="bisect-neck" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a3a22"/><stop offset="1" stop-color="#34140f"/></linearGradient>
<linearGradient id="bisect-beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".25" stop-color="#fff"/><stop offset=".75" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<clipPath id="bisect-h1"><path d="${half(1)}"/></clipPath>
<clipPath id="bisect-h0"><path d="${half(-1)}"/></clipPath>
<clipPath id="bisect-gc"><path d="${body}" transform="${T}"/></clipPath>
<filter id="bisect-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
<g id="bisect-g" transform="${T}">
<path d="${body}" fill="url(#bisect-wood)" stroke="#fff3c9" stroke-width=".7" stroke-linejoin="round"/>
<path d="M33,72 Q33,87 50,87 Q67,87 67,72" fill="none" stroke="#a82f22" stroke-width="2.2" opacity=".35"/>
<path d="M47.4,14 h5.2 v36 h-5.2Z" fill="url(#bisect-neck)"/>
<path d="M46,14 L45.2,3.6 Q50,2 54.8,3.6 L54,14Z" fill="#4a1e14"/>
<g stroke="#ffd9a0" stroke-width=".35" opacity=".7">${repeat(8, (i) => `<path d="M47.4,${(17 + i * 4.1).toFixed(1)} h5.2"/>`)}</g>
<circle cx="50" cy="60" r="6.6" fill="#2a0f12"/><circle cx="50" cy="60" r="6.6" fill="none" stroke="#fff0c0" stroke-width=".6" opacity=".8"/><circle cx="50" cy="60" r="8" fill="none" stroke="#8f2a1c" stroke-width=".5" opacity=".7"/>
<rect x="42" y="76" width="16" height="3.2" rx="1" fill="#3a1410"/>
<g stroke="#fff8e0" stroke-width=".3" opacity=".85">${repeat(4, (i) => `<path d="M${(48.3 + i * 1.13).toFixed(2)},6 V77"/>`)}</g>
<g fill="#ffe7b0">${repeat(6, (i) => `<circle cx="${i % 2 ? 56.2 : 43.8}" cy="${5 + Math.floor(i / 2) * 3.4}" r="1.1"/>`)}</g>
<path d="M35.5,66 Q37,58 43,56.5 Q38,51 39,45 Q41,39 48,37" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round" opacity=".7"/>
</g></defs>
<g id="bisect-bg">
<rect width="300" height="400" fill="url(#bisect-sky)"/>
<g stroke="#a9a2ff" stroke-width=".7" opacity=".13">${repeat(13, (i) => `<path d="M${i * 25},0 V400 M0,${i * 25 + 12} H300"/>`)}<path d="M0,337 H300 M0,362 H300 M0,387 H300"/></g>
<g fill="none" stroke="#c9c3ff" opacity=".12"><circle cx="134" cy="214" r="120"/><circle cx="134" cy="214" r="168" stroke-dasharray="2 7"/></g>
${repeat(28, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#e2deff" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="bisect-mid">
<ellipse cx="150" cy="190" rx="150" ry="170" fill="url(#bisect-halo)"/>
<ellipse cx="146" cy="338" rx="104" ry="13" fill="#03010f" opacity=".55"/>
<g opacity=".5" filter="url(#bisect-blur)" transform="translate(9 14)"><path d="${body}" transform="${T}" fill="#05020f"/></g>
<path d="M${at(-190)} L${at(190)}" stroke="#ffb45a" stroke-width="30" opacity=".12"/>
<path d="M${at(-190)} L${at(190)}" stroke="#ffd27a" stroke-width="13" opacity=".2"/>
</g>
<g id="bisect-hero">
${piece(1, 14, -4)}
${piece(-1, 12, 3)}
<path d="M${at(-200)} L${at(200)}" stroke="#fff7d6" stroke-width="5" opacity=".35"/>
<path d="M${at(-200)} L${at(200)}" stroke="#fff" stroke-width="1.6"/>
<g stroke="#fff" stroke-linecap="round">${repeat(16, () => { const t = -80 + rnd() * 150, o = (rnd() - 0.5) * 44, l = 4 + rnd() * 9; return `<path d="M${at(t, o)} L${at(t + l * 0.5, o + Math.sign(o) * l)}" stroke-width="${(rnd() * 1.4 + 0.6).toFixed(1)}" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`; })}</g>
${repeat(12, () => { const t = -90 + rnd() * 170, o = (rnd() - 0.5) * 60; return `<circle cx="${at(t, o).split(",")[0]}" cy="${at(t, o).split(",")[1]}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#ffe9a8" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`; })}
<g transform="translate(${at(108, -1)}) rotate(-20)"><circle r="13" fill="#fff" opacity=".18"/><circle r="6.5" fill="#fff"/><circle r="6.5" fill="none" stroke="#ffcf6b" stroke-width="2"/></g>
<g transform="translate(${at(-112, 1)}) rotate(-20)"><circle r="13" fill="#fff" opacity=".18"/><circle r="6.5" fill="#fff"/><circle r="6.5" fill="none" stroke="#ffcf6b" stroke-width="2"/></g>
</g>`;
};
