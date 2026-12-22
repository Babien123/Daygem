/** Elements: the gold tile lifted out of the periodic table, electrons whipping round it. */
export default ({ rnd, repeat }) => {
  // real periodic-table layout: columns used per period
  const rows = [[0, 17], [0, 1, 12, 13, 14, 15, 16, 17], [0, 1, 12, 13, 14, 15, 16, 17]];
  for (let r = 3; r < 7; r++) rows.push(Array.from({ length: 18 }, (_, i) => i));
  const cell = 15.4, x0 = 11.5, y0 = 36;
  const table = rows.map((cols, r) => cols.map((c) => `M${(x0 + c * cell).toFixed(1)},${(y0 + r * cell * 1.25).toFixed(1)}h13v17h-13z`).join("")).join("");
  const orbit = (rot, front) => `<g transform="rotate(${rot} 150 182)"><path d="M26,182 A124,40 0 0 ${front ? 0 : 1} 274,182" fill="none" stroke="#8ff5e4" stroke-width="${front ? 2.2 : 1.4}" opacity="${front ? 0.85 : 0.45}"/></g>`;
  const electron = (rot, t) => { const a = (rot * Math.PI) / 180, ex = Math.cos(t) * 124, ey = Math.sin(t) * 40; const x = 150 + ex * Math.cos(a) - ey * Math.sin(a), y = 182 + ex * Math.sin(a) + ey * Math.cos(a); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="13" fill="url(#elements-e)"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.6" fill="#f2fffb"/>`; };
  const tile = (extra) => `<rect x="-66" y="-76" width="132" height="152" rx="16" ${extra}/>`;
  return `<defs>
<radialGradient id="elements-sky" cx="50%" cy="42%" r="85%"><stop offset="0" stop-color="#149a8c"/><stop offset=".45" stop-color="#0a4f58"/><stop offset="1" stop-color="#03141f"/></radialGradient>
<radialGradient id="elements-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".8"/><stop offset=".5" stop-color="#ffc24a" stop-opacity=".22"/><stop offset="1" stop-color="#ffc24a" stop-opacity="0"/></radialGradient>
<radialGradient id="elements-e" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#b8fff2" stop-opacity=".9"/><stop offset="1" stop-color="#38e8cc" stop-opacity="0"/></radialGradient>
<linearGradient id="elements-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff8cf"/><stop offset=".3" stop-color="#ffd24a"/><stop offset=".7" stop-color="#f0a020"/><stop offset="1" stop-color="#b8640c"/></linearGradient>
<linearGradient id="elements-side" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a85c0c"/><stop offset="1" stop-color="#5a2c06"/></linearGradient>
<linearGradient id="elements-sheen" x1="0" y1="0" x2="1" y2="1"><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity=".55"/><stop offset=".58" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="elements-nb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4fd0c4"/><stop offset="1" stop-color="#0c4a5c"/></linearGradient>
<filter id="elements-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<g id="elements-bg">
<rect width="300" height="400" fill="url(#elements-sky)"/>
<path fill="#9ff2e2" opacity=".2" d="${table}"/>
<path fill="#9ff2e2" opacity=".1" d="${repeat(15, (i) => `M${(x0 + (i + 2) * cell).toFixed(1)},330h13v17h-13zm0,21h13v17h-13z`)}"/>
${repeat(26, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#d8fff6" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="elements-mid">
<ellipse cx="154" cy="312" rx="98" ry="13" fill="#010a10" opacity=".6"/>
<circle cx="150" cy="182" r="140" fill="url(#elements-halo)"/>
<g transform="translate(62 196) rotate(-14)"><rect x="-36" y="-42" width="72" height="84" rx="10" fill="url(#elements-nb)" stroke="#a8fff0" stroke-width="1.2" opacity=".75"/></g>
<g transform="translate(240 170) rotate(11)"><rect x="-36" y="-42" width="72" height="84" rx="10" fill="url(#elements-nb)" stroke="#a8fff0" stroke-width="1.2" opacity=".75"/></g>
<text font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="26" fill="#dffff8" opacity=".75"><tspan x="30" y="212" rotate="-14">Ag</tspan><tspan x="236" y="182" rotate="11">Hg</tspan></text>
${orbit(-28, false)}${orbit(34, false)}
</g>
<g id="elements-hero">
<g transform="translate(150 182) rotate(-6) scale(1.12)">
${tile('fill="#ffb020" opacity=".6" filter="url(#elements-blur)"')}
${repeat(5, (i) => tile(`fill="url(#elements-side)" transform="translate(${(5 - i) * 1.6} ${(5 - i) * 2.4})"`))}
${tile('fill="url(#elements-gold)" stroke="#fffbe0" stroke-width="2"')}
<rect x="-56" y="-66" width="112" height="132" rx="10" fill="none" stroke="#8a4a08" stroke-width="1.4" opacity=".45"/>
${tile('fill="url(#elements-sheen)"')}
<text x="-50" y="-36" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="25" fill="#5a2c06">79</text>
<text x="0" y="34" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="82" fill="#3a1c04">Au</text>
<rect x="-38" y="48" width="76" height="6" rx="3" fill="#5a2c06" opacity=".55"/>
<path d="M-50,-73.5 h84" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".9"/>
</g>
${orbit(-28, true)}${orbit(34, true)}
${electron(-28, 2.2)}${electron(34, 0.75)}${electron(-28, 0.35)}
<g stroke="#fff6c9" stroke-linecap="round" stroke-width="2.2"><path d="M222,84 l10,-10 M232,98 l14,-4 M208,76 l3,-13"/></g>
<path d="M226,104 l3,8 8,3 -8,3 -3,8 -3,-8 -8,-3 8,-3Z" fill="#fff" opacity=".9" transform="translate(-144 -18) scale(.9)"/>
</g>`;
};
