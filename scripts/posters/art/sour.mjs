/** Sour Note: a piano roll of smooth pink notes, and one acid-green note knocked a step out of line, stinging. */
export default ({ rnd, repeat }) => {
  const notes = [[-124, 46, 44], [-74, 14, 44], [-24, -18, 70], [52, 14, 44], [102, 46, 44]], si = 3, sy = -16;
  const bar = (x, y, w, fill, stroke, sw) => `<rect x="${x}" y="${y - 15}" width="${w}" height="30" rx="15" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  return `<defs>
<radialGradient id="sour-sky" cx="56%" cy="40%" r="88%"><stop offset="0" stop-color="#6a1fb0"/><stop offset=".45" stop-color="#2c0c5e"/><stop offset="1" stop-color="#0a031c"/></radialGradient>
<radialGradient id="sour-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#d8ff5a" stop-opacity=".85"/><stop offset=".45" stop-color="#8ae02a" stop-opacity=".25"/><stop offset="1" stop-color="#8ae02a" stop-opacity="0"/></radialGradient>
<linearGradient id="sour-note" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd0f4"/><stop offset=".45" stop-color="#ff6ad5"/><stop offset="1" stop-color="#b01e96"/></linearGradient>
<linearGradient id="sour-bad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbffd0"/><stop offset=".45" stop-color="#c8ff3a"/><stop offset="1" stop-color="#4aa81a"/></linearGradient>
<linearGradient id="sour-roll" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a1c78"/><stop offset=".5" stop-color="#1c0c48"/><stop offset="1" stop-color="#0c0524"/></linearGradient>
<filter id="sour-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<g id="sour-bg">
<rect width="300" height="400" fill="url(#sour-sky)"/>
<g fill="none" stroke="#d8b8ff">${repeat(7, (i) => `<circle cx="212" cy="150" r="${70 + i * 36}" stroke-width="${i % 2 ? 0.8 : 1.4}" opacity="${(0.2 - i * 0.025).toFixed(3)}"/>`)}</g>
${repeat(32, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#eee1ff" opacity="${(rnd() * 0.45 + 0.08).toFixed(2)}"/>`)}
</g>
<g id="sour-mid">
<ellipse cx="154" cy="320" rx="130" ry="15" fill="#03010c" opacity=".65"/>
<g transform="translate(150 182) rotate(-8) scale(.9)">
<rect x="-140" y="-108" width="280" height="216" rx="20" fill="#03010c" opacity=".5" transform="translate(8 14)"/>
<rect x="-140" y="-108" width="280" height="216" rx="20" fill="url(#sour-roll)" stroke="#7a5ad0" stroke-width="1.5"/>
<path d="M-122,-107 h244" stroke="#e6d8ff" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>
${repeat(6, (i) => `<rect x="-132" y="${-98 + i * 32.6}" width="264" height="31" rx="4" fill="#fff" opacity="${i % 2 ? 0.035 : 0.075}"/>`)}
<g stroke="#b9a0ff" stroke-width="1" opacity=".2">${repeat(5, (i) => `<path d="M${-82 + i * 50},-98 v196"/>`)}</g>
<rect x="52" y="-103" width="46" height="206" fill="#c8ff3a" opacity=".1"/>
</g>
<circle cx="222" cy="160" r="112" fill="url(#sour-halo)"/>
</g>
<g id="sour-hero" transform="translate(150 182) rotate(-8) scale(.9)">
${notes.map((n, i) => i === si ? `<rect x="${n[0]}" y="${n[1] - 15}" width="${n[2]}" height="30" rx="15" fill="none" stroke="#ff9be8" stroke-width="2" stroke-dasharray="5 5" opacity=".8"/>` : `<rect x="${n[0] - 5}" y="${n[1] - 20}" width="${n[2] + 10}" height="40" rx="20" fill="#ff6ad5" opacity=".2"/>${bar(n[0], n[1] + 5, n[2], "#6a0f5c", "none", 0)}${bar(n[0], n[1], n[2], "url(#sour-note)", "#ffe1fa", 1.4)}<path d="M${n[0] + 13},${n[1] - 8} h${n[2] - 26}" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".9"/>`).join("")}
<g transform="translate(74 ${sy}) rotate(-9)">
<rect x="-32" y="-22" width="64" height="44" rx="22" fill="#c8ff3a" opacity=".8" filter="url(#sour-blur)"/>
<rect x="-27" y="-12" width="54" height="34" rx="17" fill="#1f5a0c"/>
<rect x="-27" y="-18" width="54" height="34" rx="17" fill="url(#sour-bad)" stroke="#fff" stroke-width="2.2"/>
<path d="M-13,-10 h24" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
</g>
<g fill="#eaff9a" stroke="#fff" stroke-width="1" stroke-linejoin="round">${repeat(9, (i) => { const a = (-150 + i * 40) * (Math.PI / 180), c = Math.cos(a), s = Math.sin(a), r0 = 44, r1 = 64 + (i % 2) * 16; return `<path d="M${(74 + c * r0 - s * 5).toFixed(1)},${(sy + s * r0 * 0.8 + c * 5).toFixed(1)} L${(74 + c * r1).toFixed(1)},${(sy + s * r1 * 0.8).toFixed(1)} L${(74 + c * r0 + s * 5).toFixed(1)},${(sy + s * r0 * 0.8 - c * 5).toFixed(1)} Z" opacity="${i % 2 ? 1 : 0.75}"/>`; })}</g>
${repeat(10, () => `<circle cx="${(20 + rnd() * 110).toFixed(0)}" cy="${(-110 + rnd() * 90).toFixed(0)}" r="${(rnd() * 2 + 0.7).toFixed(1)}" fill="#f4ffc0" opacity="${(rnd() * 0.6 + 0.35).toFixed(2)}"/>`)}
</g>`;
};
