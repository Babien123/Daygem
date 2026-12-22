/** Bridges: numbered islands in a sunlit sea, plank bridges between them, the last one still being laid. */
export default ({ rnd, repeat }) => {
  const isl = [[150, 96, 27, "1"], [58, 150, 33, "3"], [242, 150, 33, "1"], [150, 208, 45, "3"]];
  const plank = (x1, y1, x2, y2, off) => { const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy), nx = (-dy / l) * off, ny = (dx / l) * off; const d = `M${(x1 + nx).toFixed(1)},${(y1 + ny).toFixed(1)} L${(x2 + nx).toFixed(1)},${(y2 + ny).toFixed(1)}`;
    return `<path d="${d}" stroke="#04222e" stroke-width="10" opacity=".45" transform="translate(3 9)"/><path d="${d}" stroke="#5a2c0c" stroke-width="10.5"/><path d="${d}" stroke="url(#bridges-wood)" stroke-width="8"/><path d="${d}" stroke="#4a2208" stroke-width="8" stroke-dasharray="1.2 5.5" opacity=".55"/><path d="${d}" stroke="#fff3c9" stroke-width="1.2" opacity=".8" transform="translate(-1 -3.6)"/>`; };
  const one = (x, y, s) => `<path d="M${x - 4 * s},${y - 5 * s} L${x + s},${y - 9 * s} V${y + 8 * s}" fill="none" stroke="#3a1c08" stroke-width="${4.4 * s}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const island = ([x, y, r, n], i) => { const ry = r * 0.56, t = r * 0.42;
    return `<ellipse cx="${x}" cy="${y + t + 4}" rx="${r + 16}" ry="${(ry + 9).toFixed(1)}" fill="none" stroke="#d6fbff" stroke-width="1.4" opacity=".4"/><ellipse cx="${x}" cy="${y + t + 3}" rx="${r + 7}" ry="${(ry + 4).toFixed(1)}" fill="#e9feff" opacity=".5"/>
<path d="M${x - r},${y} v${t.toFixed(1)} a${r},${ry.toFixed(1)} 0 0 0 ${2 * r},0 v${(-t).toFixed(1)}Z" fill="url(#bridges-rock)"/>
<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry.toFixed(1)}" fill="url(#bridges-sand)" stroke="#fff8dc" stroke-width="1.5"/>
<ellipse cx="${x}" cy="${y}" rx="${(r * 0.74).toFixed(1)}" ry="${(ry * 0.74).toFixed(1)}" fill="#fffbe6" opacity=".55"/>
${n === "1" ? one(x, y, r / 33) : `<text x="${x}" y="${(y + r * 0.24).toFixed(1)}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="${(r * 0.74).toFixed(0)}" fill="#3a1c08">${n}</text>`}`; };
  return `<defs>
<radialGradient id="bridges-sea" cx="36%" cy="30%" r="95%"><stop offset="0" stop-color="#3fd0d8"/><stop offset=".4" stop-color="#0f7fa3"/><stop offset=".8" stop-color="#073a66"/><stop offset="1" stop-color="#03142e"/></radialGradient>
<radialGradient id="bridges-sun" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fffbd6" stop-opacity=".8"/><stop offset=".4" stop-color="#bff7ee" stop-opacity=".25"/><stop offset="1" stop-color="#bff7ee" stop-opacity="0"/></radialGradient>
<linearGradient id="bridges-sand" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff7d0"/><stop offset=".55" stop-color="#ffd27a"/><stop offset="1" stop-color="#f09a4a"/></linearGradient>
<linearGradient id="bridges-rock" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d98a4a"/><stop offset=".5" stop-color="#9c4f26"/><stop offset="1" stop-color="#4f2114"/></linearGradient>
<linearGradient id="bridges-wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd99a"/><stop offset="1" stop-color="#c9783a"/></linearGradient>
<radialGradient id="bridges-spark" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".3" stop-color="#fff3a8" stop-opacity=".6"/><stop offset="1" stop-color="#ffd24d" stop-opacity="0"/></radialGradient>
<filter id="bridges-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="bridges-bg">
<rect width="300" height="400" fill="url(#bridges-sea)"/>
<circle cx="96" cy="100" r="170" fill="url(#bridges-sun)"/>
<g fill="none" stroke="#dffcff" stroke-linecap="round">${repeat(46, () => { const x = rnd() * 300, y = rnd() * 400, w = 8 + rnd() * 22; return `<path d="M${x.toFixed(0)},${y.toFixed(0)} q${(w / 2).toFixed(0)},-4 ${w.toFixed(0)},0" stroke-width="${(rnd() * 1 + 0.6).toFixed(1)}" opacity="${(rnd() * 0.3 + 0.08).toFixed(2)}"/>`; })}</g>
<g stroke="#bff3ff" stroke-width="1" opacity=".09">${repeat(11, (i) => `<path d="M${-340 + i * 92},400 L${60 + i * 92},168 M${640 - i * 92},400 L${240 - i * 92},168"/>`)}</g>
</g>
<g id="bridges-mid" transform="translate(150 172) scale(1.04) translate(-150 -158)">
${isl.map(([x, y, r]) => `<ellipse cx="${x + 8}" cy="${y + r * 0.62 + 8}" rx="${r + 8}" ry="${(r * 0.56 + 3).toFixed(1)}" fill="#03203a" opacity=".5" filter="url(#bridges-blur)"/>`).join("")}
<g fill="none" stroke-linecap="butt">${plank(150, 96, 58, 150, 0)}${plank(58, 150, 150, 208, -6.5)}${plank(58, 150, 150, 208, 6.5)}${plank(150, 208, 213, 168.3, 0)}</g>
<path d="M213,168.300 L242,150" stroke="#fff" stroke-width="2" stroke-dasharray="1 6" stroke-linecap="round" opacity=".8"/>
</g>
<g id="bridges-hero" transform="translate(150 172) scale(1.04) translate(-150 -158)">
${isl.map(island).join("")}
<circle cx="213" cy="166" r="30" fill="url(#bridges-spark)"/>
<g stroke="#fff" stroke-linecap="round" stroke-width="2">${repeat(8, (i) => { const a = (i * 45 + 10) * Math.PI / 180, r1 = 13 + (i % 2) * 7; return `<path d="M${(213 + Math.cos(a) * 7).toFixed(1)},${(166 + Math.sin(a) * 7).toFixed(1)} L${(213 + Math.cos(a) * r1).toFixed(1)},${(166 + Math.sin(a) * r1).toFixed(1)}" opacity=".9"/>`; })}</g>
<g fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity=".85"><path d="M40,58 q7,-9 13,0 q6,-9 13,0"/><path d="M226,64 q5,-7 10,0 q5,-7 10,0" opacity=".7"/></g>
${repeat(12, () => `<circle cx="${(30 + rnd() * 240).toFixed(0)}" cy="${(40 + rnd() * 230).toFixed(0)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
