/** Refrain: five chunky coloured keys, one pressed and blazing, while the tune so far floats above with its newest note arriving. */
export default ({ rnd, repeat }) => {
  const cols = [["#ff9cc4", "#e8468a", "#7a1648"], ["#ffe08a", "#f0a83a", "#84501a"], ["#9af5c0", "#35c27c", "#0f5e3c"], ["#a8fbff", "#3fd0e0", "#0f6a7a"], ["#c4b8ff", "#7d68f2", "#33248a"]];
  const tune = [2, 0, 3, 1, 4, 3];
  const kx = (k) => -120 + k * 49;
  const pts = tune.map((k, i) => [(-112 + i * 40).toFixed(0), (-108 - k * 13 + (i === 5 ? 34 : 0)).toFixed(0)]);
  return `<defs>
<radialGradient id="refrain-sky" cx="60%" cy="42%" r="88%"><stop offset="0" stop-color="#5a2bb8"/><stop offset=".45" stop-color="#27105e"/><stop offset="1" stop-color="#08041c"/></radialGradient>
<radialGradient id="refrain-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#8ffbff" stop-opacity=".75"/><stop offset=".5" stop-color="#3fd0e0" stop-opacity=".2"/><stop offset="1" stop-color="#3fd0e0" stop-opacity="0"/></radialGradient>
<linearGradient id="refrain-beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#d8feff" stop-opacity=".75"/><stop offset="1" stop-color="#7df9ff" stop-opacity="0"/></linearGradient>
${cols.map((c, k) => `<linearGradient id="refrain-k${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient>`).join("")}
<linearGradient id="refrain-lit" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#8ffbff"/></linearGradient>
<filter id="refrain-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="11"/></filter>
</defs>
<g id="refrain-bg">
<rect width="300" height="400" fill="url(#refrain-sky)"/>
<g stroke="#c9b8ff" stroke-width="1" fill="none">${repeat(9, (i) => `<path d="M-20,${96 + i * 22} q170,${-70 + i * 4} 340,${-18 - i * 6}" opacity="${(0.2 - i * 0.018).toFixed(3)}"/>`)}</g>
${repeat(34, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#e9e1ff" opacity="${(rnd() * 0.45 + 0.08).toFixed(2)}"/>`)}
</g>
<g id="refrain-mid">
<ellipse cx="152" cy="322" rx="136" ry="20" fill="#03010c" opacity=".65"/>
<circle cx="200" cy="170" r="130" fill="url(#refrain-halo)"/>
<g transform="translate(150 232) rotate(-6)"><path d="M${kx(3) + 3},-20 h38 l26,-250 h-90 Z" fill="url(#refrain-beam)" opacity=".5"/>
<path d="M${pts.map((p) => p.join(",")).join(" L")}" fill="none" stroke="#fff" stroke-width="1.4" stroke-dasharray="1 6" stroke-linecap="round" opacity=".6"/></g>
</g>
<g id="refrain-hero" transform="translate(150 232) rotate(-6)">
<rect x="-132" y="-46" width="264" height="132" rx="16" fill="#03010c" opacity=".5" transform="translate(6 12)"/>
<rect x="-132" y="-46" width="264" height="132" rx="16" fill="#1b0c44" stroke="#6a52d0" stroke-width="1.5"/>
<path d="M-118,-45 h236" stroke="#d6caff" stroke-width="1.5" opacity=".7" stroke-linecap="round"/>
<rect x="${kx(3) - 14}" y="-50" width="72" height="140" rx="20" fill="#7df9ff" opacity=".7" filter="url(#refrain-blur)"/>
${cols.map((c, k) => { const on = k === 3, x = kx(k), y = on ? -24 : -36, h = 104; return `<rect x="${x}" y="${y + (on ? 6 : 14)}" width="44" height="${h}" rx="9" fill="${c[2]}"/>
<rect x="${x}" y="${y}" width="44" height="${h}" rx="9" fill="url(#refrain-${on ? "lit" : "k" + k})" ${on ? 'stroke="#fff" stroke-width="2"' : `stroke="${c[0]}" stroke-width="1.2"`}/>
<path d="M${x + 8},${y + 5} h28" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="${on ? 1 : 0.75}"/>
<path d="M${x},${y + 9} a9,9 0 0 1 9,-9 h26 a9,9 0 0 1 9,9 v22 q-22,-12 -44,6 Z" fill="#fff" opacity=".18"/>
<circle cx="${x + 22}" cy="${y + h - 18}" r="5" fill="${on ? "#0f6a7a" : c[2]}" opacity="${on ? 0.8 : 0.55}"/>`; }).join("")}
${pts.map((p, i) => { const c = cols[tune[i]], last = i === 5, r = last ? 13 : 8.5; return `<circle cx="${p[0]}" cy="${p[1]}" r="${r * 2.2}" fill="${c[0]}" opacity="${last ? 0.3 : 0.16}"/><circle cx="${+p[0] + 2}" cy="${+p[1] + 3}" r="${r}" fill="#03010c" opacity=".4"/><circle cx="${p[0]}" cy="${p[1]}" r="${r}" fill="${last ? "#fff" : `url(#refrain-k${tune[i]})`}" stroke="${last ? "#8ffbff" : "#fff"}" stroke-width="${last ? 3 : 1.2}"/><circle cx="${+p[0] - r * 0.3}" cy="${+p[1] - r * 0.35}" r="${(r * 0.28).toFixed(1)}" fill="#fff" opacity=".85"/>`; }).join("")}
<g stroke="#eaffff" stroke-width="2.4" stroke-linecap="round">${repeat(8, (i) => { const a = (i * Math.PI) / 4 + 0.4, x = +pts[5][0], y = +pts[5][1]; return `<path d="M${(x + Math.cos(a) * 20).toFixed(1)},${(y + Math.sin(a) * 20).toFixed(1)} L${(x + Math.cos(a) * (27 + (i % 2) * 6)).toFixed(1)},${(y + Math.sin(a) * (27 + (i % 2) * 6)).toFixed(1)}" opacity="${i % 2 ? 0.9 : 0.55}"/>`; })}</g>
</g>`;
};
