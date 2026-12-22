/** Whack: a board of nine holes; a gold gem bursts out of the middle one, a green gem peeks, a bomb lurks with a lit fuse. */
export default ({ rnd, repeat }) => {
  const rows = [[118, 78, 0.8], [192, 94, 0.95], [268, 110, 1.1]];
  const holes = rows.flatMap(([y, dx, s]) => [-1, 0, 1].map((k) => [150 + k * dx, y, s]));
  const hole = ([x, y, s]) => `<ellipse cx="${x}" cy="${y + 3 * s}" rx="${(36 * s).toFixed(1)}" ry="${(13 * s).toFixed(1)}" fill="#b6ff9a" opacity=".35"/><ellipse cx="${x}" cy="${y}" rx="${(34 * s).toFixed(1)}" ry="${(12 * s).toFixed(1)}" fill="url(#whack-hole)"/><path d="M${(x - 34 * s).toFixed(1)},${y} A${(34 * s).toFixed(1)},${(12 * s).toFixed(1)} 0 0 1 ${(x + 34 * s).toFixed(1)},${y}" fill="none" stroke="#04150c" stroke-width="2.4" opacity=".8"/>`;
  const clip = (id, [x, y, s]) => `<clipPath id="whack-${id}"><path d="M${x - 90},${y - 220} H${x + 90} V${y} H${(x + 33 * s).toFixed(1)} A${(33 * s).toFixed(1)},${(11.5 * s).toFixed(1)} 0 0 1 ${(x - 33 * s).toFixed(1)},${y} H${x - 90}Z"/></clipPath>`;
  const gem = (c) => `<path d="M-10,-4 L-5,-10 L5,-10 L10,-4 L0,12Z" fill="${c[2]}"/><path d="M-5,-10 L5,-10 L3,-4 L-3,-4Z" fill="${c[0]}"/><path d="M-10,-4 L-5,-10 L-3,-4Z" fill="${c[1]}"/><path d="M-3,-4 L3,-4 L0,12Z" fill="${c[1]}"/><path d="M3,-4 L10,-4 L0,12Z" fill="${c[3]}"/><path d="M-10,-4 L-5,-10 L5,-10" fill="none" stroke="#fff" stroke-width=".4" stroke-linejoin="round"/>`;
  const C = holes[4], G = holes[0], B = holes[5];
  return `<defs>
<radialGradient id="whack-sky" cx="50%" cy="34%" r="90%"><stop offset="0" stop-color="#1f8a5a"/><stop offset=".5" stop-color="#0c4034"/><stop offset="1" stop-color="#030f10"/></radialGradient>
<linearGradient id="whack-board" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f9a58"/><stop offset=".5" stop-color="#3fc46a"/><stop offset="1" stop-color="#1c7a48"/></linearGradient>
<radialGradient id="whack-hole" cx="50%" cy="30%" r="75%"><stop offset="0" stop-color="#0a2a1a"/><stop offset="1" stop-color="#010604"/></radialGradient>
<radialGradient id="whack-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff2a8" stop-opacity=".95"/><stop offset=".4" stop-color="#ffc21f" stop-opacity=".35"/><stop offset="1" stop-color="#ffc21f" stop-opacity="0"/></radialGradient>
<radialGradient id="whack-bomb" cx="34%" cy="28%" r="85%"><stop offset="0" stop-color="#8a8f9c"/><stop offset=".4" stop-color="#3a3d4a"/><stop offset="1" stop-color="#0a0b12"/></radialGradient>
${clip("c1", C)}${clip("c2", G)}${clip("c3", B)}
<filter id="whack-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="whack-bg">
<rect width="300" height="400" fill="url(#whack-sky)"/>
<g stroke="#b6ffd0" stroke-linecap="round" opacity=".18">${repeat(18, () => `<path d="M${(rnd() * 300).toFixed(0)},${(rnd() * 120 - 20).toFixed(0)} v${(16 + rnd() * 50).toFixed(0)}" stroke-width="${(rnd() * 1.4 + 0.5).toFixed(1)}"/>`)}</g>
${repeat(26, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#e0ffe9" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="whack-mid">
<path d="M42,96 H266 L326,330 H-14Z" fill="#020a08" opacity=".6"/>
<path d="M38,96 Q38,80 54,80 H246 Q262,80 262,96 L318,314 V330 H-18 V314Z" fill="#0f5234"/>
<path d="M38,96 Q38,80 54,80 H246 Q262,80 262,96 L318,314 H-18Z" fill="url(#whack-board)"/>
<path d="M39,92 Q40,81.500 54,81.500 H246 Q260,81.500 261,92" fill="none" stroke="#d6ffc4" stroke-width="2" stroke-linecap="round" opacity=".9"/>
<path d="M54,80 H170 L60,314 H-18 L38,96 Q38,80 54,80Z" fill="#fff" opacity=".07"/>
${holes.map(hole).join("")}
<ellipse cx="${C[0]}" cy="${C[1] - 40}" rx="130" ry="118" fill="url(#whack-halo)"/>
</g>
<g id="whack-hero">
<g clip-path="url(#whack-c2)"><g transform="translate(${G[0]} ${G[1] - 20}) rotate(-8) scale(2.7)">${gem(["#e4fff3", "#8dffd0", "#2fd998", "#0b8f5d"])}</g></g>
<g clip-path="url(#whack-c3)"><circle cx="${B[0]}" cy="${B[1] - 16}" r="27" fill="url(#whack-bomb)" stroke="#ff4b3a" stroke-width="2.6"/><ellipse cx="${B[0] - 10}" cy="${B[1] - 27}" rx="8" ry="4" fill="#fff" opacity=".7" transform="rotate(-36 ${B[0] - 10} ${B[1] - 27})"/></g>
<rect x="${B[0] - 7}" y="${B[1] - 51}" width="14" height="10" rx="3" fill="#5a5d6c" stroke="#0a0b12" stroke-width="1.4"/>
<path d="M${B[0]},${B[1] - 51} q4,-12 14,-13" fill="none" stroke="#e9d3a0" stroke-width="3" stroke-linecap="round"/>
<circle cx="${B[0] + 15}" cy="${B[1] - 65}" r="14" fill="url(#whack-halo)"/><circle cx="${B[0] + 15}" cy="${B[1] - 65}" r="4" fill="#fff"/>
<g stroke="#ffd98a" stroke-width="1.8" stroke-linecap="round"><path d="M${B[0] + 15},${B[1] - 74} v-7 M${B[0] + 23},${B[1] - 70} l5,-5 M${B[0] + 25},${B[1] - 62} h7 M${B[0] + 7},${B[1] - 71} l-4,-5"/></g>
<g stroke="#fff2a8" stroke-linecap="round" opacity=".7">${repeat(7, (i) => `<path d="M${C[0] - 42 + i * 14},${C[1] - 6} v-${(40 + rnd() * 60).toFixed(0)}" stroke-width="${(2 + rnd() * 3).toFixed(1)}" opacity="${(0.25 + rnd() * 0.4).toFixed(2)}"/>`)}</g>
<g clip-path="url(#whack-c1)"><g transform="translate(${C[0]} ${C[1] - 52}) rotate(6) scale(6.2)"><path d="M-10,-4 L-5,-10 L5,-10 L10,-4 L0,12Z" fill="#ffc21f" opacity=".7" filter="url(#whack-blur)"/>${gem(["#fffbe0", "#ffe98a", "#ffc21f", "#c47a08"])}</g></g>
<path d="M${C[0] - 38},${C[1] - 100} l10,-13" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
<g fill="none" stroke="#fff6d0"><ellipse cx="${C[0]}" cy="${C[1] + 2}" rx="50" ry="17" stroke-width="2.6" opacity=".9"/><ellipse cx="${C[0]}" cy="${C[1] + 2}" rx="66" ry="23" stroke-width="1.4" opacity=".5"/></g>
<g stroke="#fff6d0" stroke-linecap="round" stroke-width="2.8">${repeat(9, (i) => { const a = (200 + i * 17.5) * Math.PI / 180, r0 = 78 + (i % 2) * 6, r1 = r0 + 10 + (i % 3) * 7; return `<path d="M${(C[0] + Math.cos(a) * r0).toFixed(1)},${(C[1] - 56 + Math.sin(a) * r0).toFixed(1)} L${(C[0] + Math.cos(a) * r1).toFixed(1)},${(C[1] - 56 + Math.sin(a) * r1).toFixed(1)}" opacity="${i % 2 ? 0.95 : 0.6}"/>`; })}</g>
<path d="M${C[0] + 48},${C[1] - 108} l3,9 l9,3 l-9,3 l-3,9 l-3,-9 l-9,-3 l9,-3Z" fill="#fff"/>
${repeat(12, () => `<circle cx="${(60 + rnd() * 180).toFixed(0)}" cy="${(40 + rnd() * 170).toFixed(0)}" r="${(rnd() * 2 + 0.6).toFixed(1)}" fill="#fff6d0" opacity="${(rnd() * 0.55 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
