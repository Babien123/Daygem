/** Due North: an icy globe under the aurora, four numbered city pins dropped on their parallels from north to south. */
export default ({ rnd, repeat }) => {
  const cx = 150, cy = 190, R = 104, rad = Math.PI / 180;
  const par = (lat) => ({ y: cy - R * Math.sin(lat * rad) * 0.97, rx: R * Math.cos(lat * rad), ry: R * Math.cos(lat * rad) * 0.2 });
  const pins = [[58, -50, "#ffe08a"], [31, 42, "#ffc46b"], [-3, -30, "#ffa25c"], [-36, 26, "#ff7f5f"]].map(([lat, lon, c]) => { const p = par(lat); return { x: cx + p.rx * Math.sin(lon * rad), y: p.y + p.ry * Math.cos(lon * rad), c, p }; });
  const f = (n) => n.toFixed(1);
  return `<defs>
<radialGradient id="duenorth-sky" cx="50%" cy="46%" r="85%"><stop offset="0" stop-color="#2a4fb8"/><stop offset=".45" stop-color="#14206b"/><stop offset="1" stop-color="#050624"/></radialGradient>
<linearGradient id="duenorth-aur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5dffc4" stop-opacity="0"/><stop offset=".55" stop-color="#5dffc4" stop-opacity=".5"/><stop offset="1" stop-color="#7ab8ff" stop-opacity="0"/></linearGradient>
<radialGradient id="duenorth-globe" cx="34%" cy="26%" r="85%"><stop offset="0" stop-color="#c9f4ff"/><stop offset=".3" stop-color="#4fa9e6"/><stop offset=".7" stop-color="#1c3fa0"/><stop offset="1" stop-color="#0a1250"/></radialGradient>
<radialGradient id="duenorth-halo" cx="50%" cy="50%" r="50%"><stop offset=".6" stop-color="#8fe9ff" stop-opacity=".5"/><stop offset="1" stop-color="#8fe9ff" stop-opacity="0"/></radialGradient>
<radialGradient id="duenorth-pin" cx="35%" cy="25%" r="85%"><stop offset="0" stop-color="#fffbe6"/><stop offset=".5" stop-color="#ffcf6b"/><stop offset="1" stop-color="#d9662f"/></radialGradient>
<clipPath id="duenorth-clip"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath>
<filter id="duenorth-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="12"/></filter>
</defs>
<g id="duenorth-bg">
<rect width="300" height="400" fill="url(#duenorth-sky)"/>
<g filter="url(#duenorth-blur)">${repeat(5, (i) => `<path d="M${-30 + i * 62},${10 + (i % 2) * 22} q${24 + i * 4},${50 + i * 8} ${6},${118 + (i % 3) * 22} l${34 + i * 5},0 q${18},-${70} -${6},-${118 + (i % 3) * 22}z" fill="url(#duenorth-aur)" opacity="${(0.55 + (i % 2) * 0.3).toFixed(2)}"/>`)}</g>
${repeat(46, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#e6f4ff" opacity="${(rnd() * 0.6 + 0.12).toFixed(2)}"/>`)}
<g fill="none" stroke="#a9c8ff" stroke-width="1" opacity=".1">${repeat(4, (i) => `<circle cx="${cx}" cy="${cy}" r="${R + 34 + i * 36}"/>`)}</g>
</g>
<g id="duenorth-mid">
<ellipse cx="150" cy="326" rx="108" ry="14" fill="#02031a" opacity=".6"/>
<circle cx="${cx}" cy="${cy}" r="${R + 34}" fill="url(#duenorth-halo)"/>
<path d="M${cx},${cy - R - 4} V44" stroke="#eafcff" stroke-width="2.4" stroke-linecap="round"/><path d="M${cx},32 l8,16 l-8,-4 l-8,4z" fill="#eafcff"/>
<path d="M${cx},${cy + R + 4} v22" stroke="#eafcff" stroke-width="2.4" stroke-linecap="round" opacity=".4"/>
</g>
<g id="duenorth-hero">
<circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#duenorth-globe)"/>
<g clip-path="url(#duenorth-clip)" fill="none">
<g stroke="#dff6ff" stroke-width="1" opacity=".3">${repeat(5, (i) => { const p = par(-60 + i * 30); return `<ellipse cx="${cx}" cy="${f(p.y)}" rx="${f(p.rx)}" ry="${f(p.ry)}"/>`; })}${repeat(4, (i) => `<ellipse cx="${cx}" cy="${cy}" rx="${f(R * Math.sin((20 + i * 20) * rad))}" ry="${R}" transform="rotate(-4 ${cx} ${cy})"/>`)}</g>
${pins.map((q) => `<path d="M${f(cx - q.p.rx)},${f(q.p.y)} A${f(q.p.rx)},${f(q.p.ry)} 0 0 0 ${f(cx + q.p.rx)},${f(q.p.y)}" stroke="${q.c}" stroke-width="5" opacity=".25"/><path d="M${f(cx - q.p.rx)},${f(q.p.y)} A${f(q.p.rx)},${f(q.p.ry)} 0 0 0 ${f(cx + q.p.rx)},${f(q.p.y)}" stroke="${q.c}" stroke-width="1.8" stroke-dasharray="7 5" opacity=".95"/>`).join("")}
</g>
<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#bfeaff" stroke-width="1.5" opacity=".7"/>
<path d="M${f(cx - R * 0.82)},${f(cy - R * 0.5)} A${R - 5},${R - 5} 0 0 1 ${f(cx - R * 0.2)},${f(cy - R * 0.93)}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>
<ellipse cx="${cx - 40}" cy="${cy - 52}" rx="30" ry="18" fill="#fff" opacity=".16" transform="rotate(-35 ${cx - 40} ${cy - 52})"/>
${pins.map((q) => `<g transform="translate(${f(q.x)} ${f(q.y)})"><ellipse rx="9" ry="3.4" fill="#040726" opacity=".6"/><ellipse rx="15" ry="5.5" fill="none" stroke="${q.c}" stroke-width="1.4" opacity=".7"/>
<path d="M0,0 C-4,-12 -14,-17 -14,-29 A14,14 0 1 1 14,-29 C14,-17 4,-12 0,0Z" fill="#3a1408" opacity=".45" transform="translate(3 3)"/>
<path d="M0,0 C-4,-12 -14,-17 -14,-29 A14,14 0 1 1 14,-29 C14,-17 4,-12 0,0Z" fill="url(#duenorth-pin)" stroke="#fff6d0" stroke-width="1.2"/><circle cy="-29" r="9.5" fill="#1a1450"/><path d="M-9,-35 A11,11 0 0 1 0,-40.5" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".9"/></g>`).join("")}
<text font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="14" fill="#ffe9a8" text-anchor="middle">${pins.map((q, i) => `<tspan x="${f(q.x)}" y="${f(q.y - 24)}">${i + 1}</tspan>`).join("")}</text>
<g stroke="#fff3c4" stroke-linecap="round" stroke-width="2.2">${repeat(5, (i) => { const a = (-160 + i * 35) * rad, q = pins[0]; return `<path d="M${f(q.x + Math.cos(a) * 21)},${f(q.y - 29 + Math.sin(a) * 21)} L${f(q.x + Math.cos(a) * 28)},${f(q.y - 29 + Math.sin(a) * 28)}" opacity=".85"/>`; })}</g>
</g>`;
};
