/** Counterweight: a brass balance weighed down by coral blocks; one more glowing blue circle drops toward the other pan to tip it level. */
export default ({ rnd, repeat }) => {
  const f = (v) => v.toFixed(1), rad = Math.PI / 180, px = 150, py = 108, arm = 92, T = -11, drop = 88;
  const ex = (k) => px + k * arm * Math.cos(T * rad), ey = (k) => py + k * arm * Math.sin(T * rad);
  const L = [ex(-1), ey(-1)], Rr = [ex(1), ey(1)];
  const pan = ([x, y], load) => `<g transform="translate(${f(x)} ${f(y)})">
<path d="M0,0 L-41,${drop} M0,0 L41,${drop}" stroke="#3a2208" stroke-width="3" opacity=".5"/><path d="M0,0 L-41,${drop} M0,0 L41,${drop} M0,0 V${drop - 4}" stroke="url(#counterweight-brass)" stroke-width="1.8" stroke-dasharray="4 1.500"/>
<ellipse cy="${drop}" rx="46" ry="8.500" fill="#4a2a0c"/><ellipse cy="${drop + 1}" rx="41" ry="6" fill="#2a1606"/>
<g transform="translate(0 ${drop + 2})">${load}</g>
<path d="M-46,${drop} a46,8.500 0 0 0 92,0 a46,27 0 0 1 -92,0Z" fill="url(#counterweight-bowl)"/>
<path d="M-46,${drop} a46,8.500 0 0 0 92,0" fill="none" stroke="#fff3c8" stroke-width="1.500" opacity=".9"/>
<path d="M-34,${drop + 12} a38,18 0 0 0 20,10" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" opacity=".55"/>
<circle r="5" fill="url(#counterweight-knob)" stroke="#4a2a0c" stroke-width="1"/></g>`;
  const box = (x, w, y, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="${-w / 2}" y="${-w}" width="${w}" height="${w}" rx="${f(w * 0.16)}" fill="url(#counterweight-coral)"/><path d="M${f(w * 0.2)},${-w} h${f(w * 0.14)} a${f(w * 0.16)},${f(w * 0.16)} 0 0 1 ${f(w * 0.16)},${f(w * 0.16)} v${f(w * 0.68)} a${f(w * 0.16)},${f(w * 0.16)} 0 0 1 ${f(-w * 0.16)},${f(w * 0.16)} h${f(-w * 0.14)}Z" fill="#8a1f2a" opacity=".35"/><path d="M${f(-w * 0.32)},${f(-w * 0.86)} h${f(w * 0.46)}" stroke="#fff" stroke-width="2.400" stroke-linecap="round" opacity=".7"/></g>`;
  const ball = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#counterweight-blue)"/><circle cx="${f(x - r * 0.34)}" cy="${f(y - r * 0.38)}" r="${f(r * 0.24)}" fill="#fff" opacity=".9"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#e6f5ff" stroke-width="1" opacity=".6"/>`;
  const fx = Rr[0] + 20, fy = 56;
  return `<defs>
<radialGradient id="counterweight-sky" cx="46%" cy="34%" r="95%"><stop offset="0" stop-color="#5d7396"/><stop offset=".4" stop-color="#2c3a58"/><stop offset="1" stop-color="#090c16"/></radialGradient>
<linearGradient id="counterweight-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6d0"/><stop offset=".35" stop-color="#f0bf62"/><stop offset=".7" stop-color="#b9772f"/><stop offset="1" stop-color="#5e3410"/></linearGradient>
<linearGradient id="counterweight-post" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a5a1c"/><stop offset=".3" stop-color="#fff2c4"/><stop offset=".6" stop-color="#d9a046"/><stop offset="1" stop-color="#4f2c0c"/></linearGradient>
<linearGradient id="counterweight-bowl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9b0"/><stop offset=".45" stop-color="#d59a42"/><stop offset="1" stop-color="#5e3410"/></linearGradient>
<radialGradient id="counterweight-knob" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#fffbe6"/><stop offset=".5" stop-color="#f0bf62"/><stop offset="1" stop-color="#6e4012"/></radialGradient>
<linearGradient id="counterweight-coral" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc0a6"/><stop offset=".45" stop-color="#ff7a59"/><stop offset="1" stop-color="#d1433a"/></linearGradient>
<radialGradient id="counterweight-blue" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#f2fbff"/><stop offset=".4" stop-color="#7cc4ff"/><stop offset="1" stop-color="#1f5fc4"/></radialGradient>
<radialGradient id="counterweight-glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#9ad4ff" stop-opacity=".8"/><stop offset=".45" stop-color="#5aa8ff" stop-opacity=".25"/><stop offset="1" stop-color="#5aa8ff" stop-opacity="0"/></radialGradient>
<radialGradient id="counterweight-warm" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd48a" stop-opacity=".7"/><stop offset="1" stop-color="#ffb060" stop-opacity="0"/></radialGradient>
<linearGradient id="counterweight-trail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ad4ff" stop-opacity="0"/><stop offset="1" stop-color="#c8e8ff" stop-opacity=".75"/></linearGradient>
<filter id="counterweight-blur" x="-40%" y="-150%" width="180%" height="400%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<g id="counterweight-bg">
<rect width="300" height="400" fill="url(#counterweight-sky)"/>
<g fill="none" stroke="#c4d4f4">${repeat(6, (i) => `<circle cx="${px}" cy="${py}" r="${50 + i * 44}" opacity="${(0.13 - i * 0.015).toFixed(2)}"${i % 2 ? ' stroke-dasharray="2 7"' : ""}/>`)}</g>
<g stroke="#c4d4f4" stroke-width=".7" opacity=".08">${repeat(7, (i) => `<path d="M0,${322 + i * 13} H300"/>`)}</g>
${repeat(28, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#e6eeff" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="counterweight-mid">
<circle cx="${px}" cy="${py + 40}" r="130" fill="url(#counterweight-warm)"/>
<ellipse cx="150" cy="338" rx="112" ry="13" fill="#04060c" opacity=".7" filter="url(#counterweight-blur)"/>
<path d="M108,338 h84 l-10,-12 h-64Z" fill="url(#counterweight-brass)"/><path d="M96,346 h108 a4,4 0 0 0 0,-8 h-108 a4,4 0 0 0 0,8Z" fill="url(#counterweight-brass)" stroke="#4a2a0c" stroke-width=".8"/>
<path d="M144.500,${py} L141.500,326 h17 L155.500,${py}Z" fill="url(#counterweight-post)"/>
<ellipse cx="150" cy="300" rx="11" ry="5" fill="url(#counterweight-brass)" stroke="#4a2a0c" stroke-width=".8"/><ellipse cx="150" cy="150" rx="8" ry="3.500" fill="url(#counterweight-brass)" stroke="#4a2a0c" stroke-width=".8"/>
<g stroke="#fff3c8" stroke-linecap="round" opacity=".7">${repeat(9, (i) => { const a = (90 + (i - 4) * 9) * rad, r0 = 78, r1 = i % 4 ? 84 : 90; return `<path d="M${f(px + Math.cos(a) * r0)},${f(py + Math.sin(a) * r0)} L${f(px + Math.cos(a) * r1)},${f(py + Math.sin(a) * r1)}" stroke-width="${i % 4 ? 1.1 : 2}"/>`; })}</g>
<circle cx="${f(fx)}" cy="${fy}" r="54" fill="url(#counterweight-glow)"/>
<path d="M${f(fx - 18)},-10 V${fy} h36 V-10Z" fill="url(#counterweight-trail)" opacity=".6"/>
<path d="M${f(fx - 22)},10 v34 M${f(fx + 23)},2 v40" stroke="#c8e8ff" stroke-width="1.600" stroke-linecap="round" opacity=".5"/>
</g>
<g id="counterweight-hero">
${pan(L, box(-18, 38, 0) + box(19, 31, 0) + box(-3, 27, -37, -9))}
${pan(Rr, `<circle cx="20" cy="-19" r="18" fill="none" stroke="#c8e8ff" stroke-width="1.600" stroke-dasharray="3 4" opacity=".85"/>` + ball(-18, -19.5, 19.5))}
<g transform="rotate(${T} ${px} ${py})">
<path d="M${px},${py} l-7,74 h14Z" fill="#04060c" opacity=".35" transform="translate(3 3)"/>
<path d="M${px},${py} l-5,70 l5,10 l5,-10Z" fill="url(#counterweight-post)" stroke="#4a2a0c" stroke-width=".8"/>
<rect x="${px - arm - 8}" y="${py - 2}" width="${arm * 2 + 16}" height="14" rx="7" fill="#04060c" opacity=".4"/>
<rect x="${px - arm - 8}" y="${py - 7.5}" width="${arm * 2 + 16}" height="15" rx="7.500" fill="url(#counterweight-brass)" stroke="#4a2a0c" stroke-width=".8"/>
<path d="M${px - arm - 2},${py - 4} h${arm * 2 + 4}" stroke="#fff" stroke-width="1.600" stroke-linecap="round" opacity=".7"/>
</g>
<circle cx="${px}" cy="${py}" r="16" fill="url(#counterweight-knob)" stroke="#4a2a0c" stroke-width="1.500"/><circle cx="${px}" cy="${py}" r="6" fill="#4a2a0c"/><circle cx="${px - 5}" cy="${py - 6}" r="3" fill="#fff" opacity=".9"/>
<path d="M${px - 9},${py - 13} L${px},${py - 34} L${px + 9},${py - 13}Z" fill="url(#counterweight-brass)" stroke="#4a2a0c" stroke-width=".8"/>
${ball(f(fx) * 1, fy, 20)}
<g stroke="#e6f5ff" stroke-linecap="round" stroke-width="1.800" opacity=".8"><path d="M${f(fx - 26)},${fy + 8} l-7,6 M${f(fx + 26)},${fy + 8} l7,6 M${f(fx)},${fy + 27} v8"/></g>
${repeat(9, () => `<circle cx="${(30 + rnd() * 240).toFixed(0)}" cy="${(40 + rnd() * 240).toFixed(0)}" r="${(rnd() * 1.5 + 0.6).toFixed(1)}" fill="#fff3d0" opacity="${(rnd() * 0.5 + 0.3).toFixed(2)}"/>`)}
</g>`.replace(/(\.\d)00\b/g, "$1");
};
