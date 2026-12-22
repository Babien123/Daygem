/** Capitals: a domed capitol at dusk, the sun going down behind it and the capital's star blazing on its spire. */
export default ({ rnd, repeat }) => {
  const f = (v) => v.toFixed(1), rad = Math.PI / 180;
  const star = (cx, cy, R, r) => repeat(10, (i) => { const a = (i * 36 - 90) * rad, q = i % 2 ? r : R; return `${i ? "L" : "M"}${f(cx + Math.cos(a) * q)},${f(cy + Math.sin(a) * q)}`; }) + "Z";
  const sky = (x0, w, hs, y0, col, op) => { let x = x0, d = ""; hs.forEach((h, i) => { const bw = w[i % w.length]; d += `M${x},400 V${y0 - h} h${bw} V400Z`; x += bw + 2; }); return `<path d="${d}" fill="${col}" opacity="${op}"/>`; };
  const cols = (x0, n, step, y, h, w) => repeat(n, (i) => `<rect x="${f(x0 + i * step)}" y="${y}" width="${w}" height="${h}" rx="${w / 2}"/>`);
  return `<defs>
<linearGradient id="capitals-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#120c3a"/><stop offset=".3" stop-color="#43227a"/><stop offset=".55" stop-color="#b8457e"/><stop offset=".72" stop-color="#ff8a55"/><stop offset=".86" stop-color="#ffc878"/><stop offset="1" stop-color="#ffe2a0"/></linearGradient>
<radialGradient id="capitals-sun" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fffbe6"/><stop offset=".3" stop-color="#ffe9a8" stop-opacity=".95"/><stop offset=".55" stop-color="#ffb866" stop-opacity=".45"/><stop offset="1" stop-color="#ff8a55" stop-opacity="0"/></radialGradient>
<radialGradient id="capitals-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff8d0" stop-opacity=".95"/><stop offset=".35" stop-color="#ffd470" stop-opacity=".4"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
<linearGradient id="capitals-wall" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6a4bb8"/><stop offset=".45" stop-color="#34226e"/><stop offset="1" stop-color="#130b36"/></linearGradient>
<linearGradient id="capitals-dome" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffb37a"/><stop offset=".14" stop-color="#8a5fd0"/><stop offset=".5" stop-color="#3b2780"/><stop offset="1" stop-color="#150c3c"/></linearGradient>
<linearGradient id="capitals-lit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6cf"/><stop offset=".6" stop-color="#ffc56a"/><stop offset="1" stop-color="#ff8a4a"/></linearGradient>
<linearGradient id="capitals-col" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffd9b0"/><stop offset=".35" stop-color="#7a5cc4"/><stop offset="1" stop-color="#1d1250"/></linearGradient>
<linearGradient id="capitals-star" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#fff0a8"/><stop offset="1" stop-color="#ffb93c"/></linearGradient>
<linearGradient id="capitals-beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff3c4" stop-opacity=".5"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></linearGradient>
</defs>
<g id="capitals-bg">
<rect width="300" height="400" fill="url(#capitals-sky)"/>
${repeat(34, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 170).toFixed(0)}" r="${(rnd() * 1.1 + 0.3).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.6 + 0.2).toFixed(2)}"/>`)}
<circle cx="150" cy="268" r="170" fill="url(#capitals-sun)"/>
<g fill="#ffe9b0" opacity=".1">${repeat(12, (i) => { const a = (-172 + i * 15) * rad, b = (-166 + i * 15) * rad; return `<path d="M150,268 L${f(150 + Math.cos(a) * 420)},${f(268 + Math.sin(a) * 420)} L${f(150 + Math.cos(b) * 420)},${f(268 + Math.sin(b) * 420)}Z"/>`; })}</g>
<g fill="#ff9aa0" opacity=".3">${repeat(6, (i) => `<rect x="${(rnd() * 260 - 30).toFixed(0)}" y="${150 + i * 17}" width="${(70 + rnd() * 90).toFixed(0)}" height="${f(2 + rnd() * 3)}" rx="2"/>`)}</g>
${sky(-6, [22, 30, 18, 26], [96, 128, 104, 150, 112, 90, 124, 100, 136, 96, 118, 146, 100, 132], 400, "#8a4a9c", 0.6)}
</g>
<g id="capitals-mid">
<path d="M150,270 L96,-10 H126Z M150,270 L196,-10 H226Z" fill="url(#capitals-beam)" opacity=".35"/>
${sky(-10, [30, 24, 34], [70, 98, 62, 0, 0, 0, 0, 0, 86, 104, 72], 400, "#2c1a64", 1)}
<g fill="#ffd38a">${repeat(22, (i) => { const left = i % 2, x = (left ? 1 : 268) + rnd() * 28, y = 306 + rnd() * 80; return `<rect x="${f(x)}" y="${f(y)}" width="4" height="6" opacity="${f(0.5 + rnd() * 0.5)}"/>`; })}</g>
<circle cx="150" cy="74" r="74" fill="url(#capitals-halo)"/>
<g stroke="#fff3c4" stroke-linecap="round">${repeat(12, (i) => { const a = (i * 30 + 15) * rad, l0 = 38 + (i % 2) * 4, l1 = l0 + 10 + (i % 3) * 7; return `<path d="M${f(150 + Math.cos(a) * l0)},${f(74 + Math.sin(a) * l0)} L${f(150 + Math.cos(a) * l1)},${f(74 + Math.sin(a) * l1)}" stroke-width="${i % 2 ? 1.2 : 2}" opacity="${i % 2 ? 0.45 : 0.8}"/>`; })}</g>
</g>
<g id="capitals-hero">
<path d="M36,400 V284 h228 V400Z" fill="url(#capitals-wall)"/>
<rect x="44" y="296" width="212" height="46" fill="url(#capitals-lit)" opacity=".92"/>
<g fill="url(#capitals-col)">${cols(44, 5, 13.2, 294, 50, 7.5)}${cols(203.4, 5, 13.2, 294, 50, 7.5)}</g>
<path d="M32,276 h236 v10 h-236Z M36,342 h228 v8 h-228Z" fill="#2a1b62"/><path d="M32,276 h236" stroke="#ffc8a0" stroke-width="1.6" opacity=".9"/>
<path d="M100,400 V262 h100 V400Z" fill="url(#capitals-wall)"/>
<rect x="107" y="270" width="86" height="72" fill="url(#capitals-lit)"/>
<g fill="url(#capitals-col)">${cols(107, 6, 15.4, 268, 76, 9)}</g>
<path d="M92,264 L150,236 L208,264Z" fill="#3a2780"/><path d="M92,264 L150,236" stroke="#ffc8a0" stroke-width="1.8" stroke-linecap="round"/><path d="M110,260 L150,242 L190,260Z" fill="#1b1150"/>
<path d="M92,262 h116 v8 h-116Z M88,342 h124 v9 h-124Z M78,351 h144 v9 h-144Z M68,360 h164 v40 h-164Z" fill="#231658"/><path d="M88,342 h124 M78,351 h144 M68,360 h164" stroke="#a98ae6" stroke-width="1.2" opacity=".7"/>
<rect x="108" y="206" width="84" height="34" fill="url(#capitals-dome)"/><path d="M104,204 h92 v7 h-92Z" fill="#2a1b62"/><path d="M104,204 h92" stroke="#ffc8a0" stroke-width="1.5"/>
<g fill="url(#capitals-lit)">${repeat(7, (i) => `<path d="M${114.5 + i * 11},236 v-14 a3.500,3.500 0 0 1 7,0 v14Z"/>`)}</g>
<path d="M110,205 C110,150 132,136 150,134 C168,136 190,150 190,205Z" fill="url(#capitals-dome)"/>
<g fill="none" stroke="#0e0730" stroke-width="1.3" opacity=".5"><path d="M150,134 V205 M150,134 C138,150 132,176 131,205 M150,134 C162,150 168,176 169,205 M150,134 C174,146 181,176 181,205"/></g>
<path d="M111.500,203 C112,154 131,139 148,135" fill="none" stroke="#ffe0b8" stroke-width="2.4" stroke-linecap="round"/>
<path d="M121,196 C122,166 131,150 142,143" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".28"/>
<rect x="141" y="116" width="18" height="20" fill="url(#capitals-dome)"/><rect x="145.500" y="120" width="3.500" height="12" rx="1.700" fill="url(#capitals-lit)"/><rect x="151.500" y="120" width="3.500" height="12" rx="1.700" fill="url(#capitals-lit)"/>
<path d="M138,117 h24 v-3 h-24Z M142,114 a8,9 0 0 1 16,0Z" fill="#34226e"/><path d="M150,106 V92" stroke="#d9c4ff" stroke-width="2.4" stroke-linecap="round"/>
<path d="${star(152, 77, 31, 13)}" fill="#7a3a10" opacity=".5"/>
<path d="${star(150, 74, 31, 13)}" fill="url(#capitals-star)" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/>
<path d="${star(150, 74, 31, 13).split("L").slice(0, 2).join("L")} L150,74Z" fill="#fff" opacity=".55"/>
<g fill="#fff"><path d="M218,60 l2,6 6,2 -6,2 -2,6 -2,-6 -6,-2 6,-2Z" opacity=".85"/><path d="M84,104 l1.500,4.500 4.500,1.500 -4.500,1.500 -1.500,4.500 -1.500,-4.500 -4.500,-1.500 4.500,-1.500Z" opacity=".7"/></g>
${repeat(9, () => `<circle cx="${(40 + rnd() * 220).toFixed(0)}" cy="${(40 + rnd() * 200).toFixed(0)}" r="${(rnd() * 1.4 + 0.6).toFixed(1)}" fill="#fff3c4" opacity="${(rnd() * 0.5 + 0.35).toFixed(2)}"/>`)}
</g>`.replace(/(\.\d)00\b/g, "$1");
};
