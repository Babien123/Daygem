/** Afterimage: an eye with the flashed tile pattern burned into its pupil, floating on a pink and a teal after-glow above the tile grid. */
export default ({ rnd, repeat }) => {
  const A = [112, 168], B = [190, 196], r = 76;
  // lens where the two discs overlap
  const dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy), h = Math.sqrt(r * r - (d * d) / 4);
  const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, ux = (-dy / d) * h, uy = (dx / d) * h;
  const lens = `M${(mx + ux).toFixed(1)},${(my + uy).toFixed(1)} A${r},${r} 0 0 1 ${(mx - ux).toFixed(1)},${(my - uy).toFixed(1)} A${r},${r} 0 0 1 ${(mx + ux).toFixed(1)},${(my + uy).toFixed(1)}Z`;
  const eye = "M34,184 Q150,72 266,184 Q150,296 34,184Z";
  const lit = [0, 2, 4, 7, 8];
  // perspective floor of tiles under the eye
  const fl = (c, rw) => { const y = 292 + rw * 17 + rw * rw * 3.4, k = 0.62 + rw * 0.17, w = 44 * k; return [150 + (c - 2.5) * w * 1.12, y, w, 12 + rw * 4.6]; };
  const hot = { 2: 1, 7: 1, 9: 1, 16: 1 };
  return `<defs>
<radialGradient id="afterimage-sky" cx="50%" cy="44%" r="85%"><stop offset="0" stop-color="#5a1a6e"/><stop offset=".5" stop-color="#2a0c3c"/><stop offset="1" stop-color="#0a0314"/></radialGradient>
<radialGradient id="afterimage-p" cx="34%" cy="28%" r="80%"><stop offset="0" stop-color="#ffb3d2"/><stop offset=".4" stop-color="#ff3d88"/><stop offset="1" stop-color="#b40f5c"/></radialGradient>
<radialGradient id="afterimage-t" cx="34%" cy="28%" r="80%"><stop offset="0" stop-color="#b8fff4"/><stop offset=".4" stop-color="#1fdccb"/><stop offset="1" stop-color="#078a94"/></radialGradient>
<radialGradient id="afterimage-iris" cx="50%" cy="50%" r="50%"><stop offset=".3" stop-color="#3a0d52"/><stop offset=".62" stop-color="#8f52e0"/><stop offset=".9" stop-color="#e8d6ff"/><stop offset="1" stop-color="#fff"/></radialGradient>
<linearGradient id="afterimage-glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".45" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#14041f" stop-opacity=".45"/></linearGradient>
<filter id="afterimage-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="14"/></filter>
</defs>
<g id="afterimage-bg">
<rect width="300" height="400" fill="url(#afterimage-sky)"/>
<g fill="none" stroke="#e9b8ff" opacity=".1">${repeat(7, (i) => `<circle cx="150" cy="184" r="${52 + i * 30}"/>`)}</g>
<g stroke="#ffd0f0" opacity=".1">${repeat(24, (i) => `<path d="M${(150 + Math.cos(i * 0.262) * 150).toFixed(0)},${(184 + Math.sin(i * 0.262) * 150).toFixed(0)} L${(150 + Math.cos(i * 0.262) * 300).toFixed(0)},${(184 + Math.sin(i * 0.262) * 300).toFixed(0)}"/>`)}</g>
${repeat(6, (c) => repeat(4, (rw) => { const [x, y, w, hh] = fl(c, rw), on = hot[rw * 6 + c]; return `<rect x="${(x - w / 2 + 2).toFixed(1)}" y="${y.toFixed(1)}" width="${(w - 4).toFixed(1)}" height="${hh.toFixed(1)}" rx="${(3 + rw).toFixed(0)}" fill="${on ? "#ffe66b" : "#7a3d9c"}" opacity="${(on ? 0.6 + rw * 0.12 : 0.1 + rw * 0.09).toFixed(2)}"/>${on ? `<ellipse cx="${x.toFixed(0)}" cy="${(y + hh / 2).toFixed(0)}" rx="${w.toFixed(0)}" ry="${(hh * 1.3).toFixed(0)}" fill="#ffe66b" opacity="${(0.05 + rw * 0.04).toFixed(2)}"/>` : ""}`; }))}
${repeat(28, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 300).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#ffe3fa" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="afterimage-mid">
<g filter="url(#afterimage-blur)" opacity=".7"><circle cx="${A[0]}" cy="${A[1]}" r="${r + 6}" fill="#ff2f7e"/><circle cx="${B[0]}" cy="${B[1]}" r="${r + 6}" fill="#12d6c8"/></g>
<circle cx="${A[0] + 5}" cy="${A[1] + 8}" r="${r}" fill="#3d0424" opacity=".6"/>
<circle cx="${A[0]}" cy="${A[1]}" r="${r}" fill="url(#afterimage-p)"/>
<circle cx="${B[0]}" cy="${B[1]}" r="${r}" fill="url(#afterimage-t)" opacity=".93"/>
<path d="${lens}" fill="#fff6fb" opacity=".72"/>
<g fill="none" stroke="#fff" stroke-linecap="round"><path d="M56,132 a${r},${r} 0 0 1 52,-40" stroke-width="3.5" opacity=".7"/><path d="M252,236 a${r},${r} 0 0 1 -40,32" stroke-width="2" opacity=".45"/><circle cx="${A[0]}" cy="${A[1]}" r="${r - 1}" stroke-width="1.4" opacity=".4"/><circle cx="${B[0]}" cy="${B[1]}" r="${r - 1}" stroke-width="1.4" opacity=".5"/></g>
<g fill="none" stroke-width="2">${repeat(3, (i) => `<path d="${eye}" transform="translate(${-(i + 1) * 9} ${-(i + 1) * 6})" stroke="#ff8fc0" opacity="${(0.32 - i * 0.09).toFixed(2)}"/><path d="${eye}" transform="translate(${(i + 1) * 9} ${(i + 1) * 6})" stroke="#8ffff0" opacity="${(0.32 - i * 0.09).toFixed(2)}"/>`)}</g>
</g>
<g id="afterimage-hero">
<path d="${eye}" fill="#14041f" opacity=".5" transform="translate(4 8)"/>
<path d="${eye}" fill="#1c0830" opacity=".82"/>
<circle cx="150" cy="184" r="50" fill="url(#afterimage-iris)"/>
<g stroke="#fff" stroke-linecap="round" opacity=".5">${repeat(28, (i) => `<path d="M${(150 + Math.cos(i * 0.2244) * 34).toFixed(1)},${(184 + Math.sin(i * 0.2244) * 34).toFixed(1)} L${(150 + Math.cos(i * 0.2244) * (41 + (i % 3) * 3)).toFixed(1)},${(184 + Math.sin(i * 0.2244) * (41 + (i % 3) * 3)).toFixed(1)}" stroke-width="${i % 2 ? 1.6 : 0.8}"/>`)}</g>
<rect x="121" y="155" width="58" height="58" rx="13" fill="#0d0318"/>
${repeat(9, (i) => { const x = 127 + (i % 3) * 16, y = 161 + Math.floor(i / 3) * 16, on = lit.includes(i); return `<rect x="${x}" y="${y}" width="14" height="14" rx="3.5" fill="${on ? "#fff7c2" : "#4a2466"}" opacity="${on ? 1 : 0.75}"/>`; })}
<circle cx="150" cy="184" r="42" fill="#ffe66b" opacity=".16"/>
<path d="${eye}" fill="url(#afterimage-glass)"/>
<path d="${eye}" fill="none" stroke="#2a0c3c" stroke-width="7" opacity=".5"/>
<path d="${eye}" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>
<path d="M52,172 Q150,84 248,172" fill="none" stroke="#fff" stroke-width="1.4" opacity=".5"/>
<ellipse cx="126" cy="150" rx="13" ry="7" fill="#fff" opacity=".85" transform="rotate(-28 126 150)"/><circle cx="176" cy="214" r="3.4" fill="#fff" opacity=".7"/>
<g fill="#fff"><path d="M236,96 l3,10 l10,3 l-10,3 l-3,10 l-3,-10 l-10,-3 l10,-3Z"/><path d="M62,238 l2,7 l7,2 l-7,2 l-2,7 l-2,-7 l-7,-2 l7,-2Z" opacity=".8"/></g>
${repeat(5, (i) => `<rect x="${[38, 250, 30, 256, 232][i]}" y="${[92, 150, 250, 262, 44][i]}" width="${14 - i}" height="${14 - i}" rx="4" fill="${i % 2 ? "#8ffff0" : "#ff9cc8"}" opacity="${(0.75 - i * 0.1).toFixed(2)}" transform="rotate(${-20 + i * 14} ${[45, 257, 37, 263, 239][i]} ${[99, 157, 257, 269, 51][i]})"/>`)}
</g>`;
};
