/** Shape Rush: three real country silhouettes (Italy, Spain, Madagascar) streaking past as glossy tokens, the right answer lit below. */
const MG = "M126 -317l2 5 3 5 7 11 3 5 3 4 1 9 5 15 4 21 1 22 1 10 3 10 6 9 1 11 -3 11 -5 11 -2 2 -2 3 -5 -3 -3 -5 -4 -10 -2 -6 -6 0 -4 3 -1 2 1 6 1 5 1 6 0 7 1 2 2 1 2 5 0 11 -1 5 -4 5 0 2 2 3 -2 1 -4 2 -2 2 -3 5 -4 9 0 5 2 15 -1 11 -5 20 -3 9 -5 12 -6 15 -6 18 -6 20 -4 12 -4 11 -7 20 -5 21 -8 23 -10 25 -1 3 -3 13 -2 12 -3 11 -6 18 0 6 -2 5 -5 12 -3 4 -1 5 -1 5 -2 6 -4 10 -6 9 -4 3 -9 5 -4 1 -10 0 -9 3 -10 5 -10 6 -4 3 -4 1 -12 1 -4 -1 -13 -10 -4 -1 -10 -2 -3 0 -2 -2 -4 -5 -8 -4 -1 -1 -2 -3 0 -3 -2 -4 -2 -6 -3 -5 -7 -8 0 -3 -1 -9 0 -6 -1 -11 1 -5 2 -4 -1 -5 -3 -6 -1 -5 -2 -5 -7 -9 -2 -4 -1 -5 -3 -14 -1 -5 0 -10 1 -6 2 -4 0 -2 1 -3 2 -2 1 -2 3 -14 3 -3 5 -1 4 -4 3 -5 2 -9 6 -10 3 -5 5 -8 4 -11 2 -5 1 -5 1 -12 0 -6 0 -5 -3 -6 -6 -10 0 -10 -1 -6 -2 -5 -3 -6 -3 -10 -2 -16 0 -6 -1 -5 -2 -5 1 -9 19 -32 1 -4 -1 -9 0 -6 1 -2 5 -2 16 -2 2 -1 4 -2 5 -6 2 -1 3 0 1 3 2 1 6 -2 3 -1 2 1 1 -2 1 -3 1 -2 2 -1 8 -1 5 -1 7 -2 7 8 4 1 2 -2 -5 -4 0 -2 0 -2 2 -5 4 -4 9 -7 9 -7 3 0 2 1 2 8 1 2 3 -4 0 -3 -1 -3 0 -2 0 -2 4 -5 4 -5 2 -5 1 -3 4 -3 2 3 1 3 -1 2 -2 2 0 4 2 0 2 0 3 -6 3 -6 3 -3 2 -2 4 1 5 1 -7 -6 -2 -8 8 -14 0 -3 2 -2 -4 -5 -1 -2 1 -3 2 -4 2 -2 2 -1 2 2 5 4 3 0 4 -4 3 -4 4 -3 5 -2 8 -7 6 -16 0 -4 -1 -6 -2 -5 -3 -6 5 -1 6 -6 8 -11 3 0 2 2 1 3 1 2 6 6 2 3z";
const bbox = (d) => {
  let x = 0, y = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [, c, a] of d.matchAll(/([Mlz])([^Mlz]*)/g)) {
    const n = (a.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
    for (let i = 0; i < n.length; i += 2) {
      if (c === "M" && i === 0) { x = n[i]; y = n[i + 1]; } else { x += n[i]; y += n[i + 1]; }
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
  }
  return [x0, y0, x1, y1];
};
export default ({ rnd, repeat, shapes }) => {
  // token: silhouette `k` centred on (cx,cy), `h` px tall, tilted `rot`, extruded down-right
  const token = (k, d, cx, cy, h, rot, deep, line) => {
    const [x0, y0, x1, y1] = bbox(d), s = h / (y1 - y0), o = (2.2 / s).toFixed(1);
    const u = (attrs) => `<use href="#shaperush-${k}" ${attrs}/>`;
    return `<g transform="translate(${cx} ${cy}) rotate(${rot}) scale(${s.toFixed(3)}) translate(${-(x0 + x1) / 2} ${-(y0 + y1) / 2})">${u(`fill="${line}" opacity=".5" filter="url(#shaperush-blur)"`)}
<g fill="${deep}">${repeat(4, (i) => `<use href="#shaperush-${k}" x="${(o * (4 - i)).toFixed(0)}" y="${(o * 1.2 * (4 - i)).toFixed(0)}"/>`)}</g>
${u(`fill="url(#shaperush-${k}g)" stroke="${line}" stroke-width="${(1.6 / s).toFixed(1)}" stroke-linejoin="round"`)}${u(`fill="url(#shaperush-sheen)"`)}</g>`;
  };
  const trail = (x, y, w, len, col, o) => repeat(5, (i) => { const t = (i - 2) * (w / 5), l = len * (0.45 + rnd() * 0.55); return `<path d="M${(x + t).toFixed(0)},${(y + t * 0.55).toFixed(0)} l${(l * 0.52).toFixed(0)},${(-l * 0.86).toFixed(0)}" stroke-width="${(w / 7 + rnd() * 3).toFixed(0)}" opacity="${(o * (0.4 + rnd() * 0.6)).toFixed(1)}"/>`; });
  const grad = (k, a, b, c) => `<linearGradient id="shaperush-${k}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
  return `<defs>
<radialGradient id="shaperush-sky" cx="42%" cy="40%" r="85%"><stop offset="0" stop-color="#3350c8"/><stop offset=".5" stop-color="#16226e"/><stop offset="1" stop-color="#050822"/></radialGradient>
<radialGradient id="shaperush-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe98a" stop-opacity=".75"/><stop offset=".5" stop-color="#ffb23f" stop-opacity=".2"/><stop offset="1" stop-color="#ffb23f" stop-opacity="0"/></radialGradient>
${grad("it", "#fffbd0", "#ffd23f", "#f08a12")}${grad("au", "#ffd0e0", "#ff5d8f", "#b81c5a")}${grad("mg", "#d8fbff", "#4de1ff", "#0e86c4")}
<linearGradient id="shaperush-sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#1a0630" stop-opacity=".2"/></linearGradient>
<filter id="shaperush-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="9"/></filter>
<path id="shaperush-it" d="${shapes.Italy.d}"/><path id="shaperush-au" d="${shapes.Spain.d}"/><path id="shaperush-mg" d="${MG}"/>
</defs>
<g id="shaperush-bg">
<rect width="300" height="400" fill="url(#shaperush-sky)"/>
<g fill="none" stroke="#9db4ff" opacity=".12" transform="translate(150 190) rotate(30)">${repeat(7, (i) => `<ellipse rx="${40 + i * 34}" ry="${52 + i * 44}"/>`)}</g>
<g stroke="#c4d2ff" stroke-linecap="round">${repeat(11, () => { const x = rnd() * 330 - 30, y = rnd() * 400 + 20, l = 20 + rnd() * 70; return `<path d="M${x.toFixed(0)},${y.toFixed(0)} l${(l * 0.52).toFixed(0)},${(-l * 0.86).toFixed(0)}" stroke-width="${(rnd() * 1.6 + 0.4).toFixed(1)}" opacity="${(rnd() * 0.2 + 0.05).toFixed(2)}"/>`; })}</g>
<g fill="#e2e9ff">${repeat(18, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" opacity="${(rnd() * 0.5 + 0.1).toFixed(1)}"/>`)}</g>
</g>
<g id="shaperush-mid">
<ellipse cx="150" cy="330" rx="118" ry="15" fill="#02030f" opacity=".65"/>
<g stroke-linecap="round" stroke="#ff5d8f">${trail(240, 60, 50, 90, 0, 0.6)}</g><g stroke-linecap="round" stroke="#4de1ff">${trail(70, 196, 40, 120, 0, 0.55)}</g>
${token("au", shapes.Spain.d, 232, 86, 72, 10, "#6b0f3a", "#ffd9e6")}
${token("mg", MG, 58, 220, 96, 14, "#07487a", "#e3fbff")}
<circle cx="150" cy="168" r="140" fill="url(#shaperush-halo)"/>
</g>
<g id="shaperush-hero">
<g stroke-linecap="round" stroke="#ffd23f">${trail(186, 60, 70, 90, 0, 0.6)}</g>
${token("it", shapes.Italy.d, 150, 152, 196, -8, "#8a4a06", "#fffbe0")}
<g fill="#fff"><path d="M226,150 l3,10 l10,3 l-10,3 l-3,10 l-3,-10 l-10,-3 l10,-3Z"/><path d="M92,196 l2,7 l7,2 l-7,2 l-2,7 l-2,-7 l-7,-2 l7,-2Z" opacity=".85"/></g>
<g transform="translate(150 276)">
<rect x="-104" y="-13" width="98" height="30" rx="15" fill="#06301c"/><rect x="-106" y="-17" width="98" height="30" rx="15" fill="#2fd98a"/><rect x="-106" y="-17" width="98" height="30" rx="15" fill="url(#shaperush-sheen)"/>
<path d="M-70,-2 l8,8 l15,-16" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
<rect x="10" y="-13" width="98" height="30" rx="15" fill="#04061c"/><rect x="8" y="-17" width="98" height="30" rx="15" fill="#27357e" stroke="#93a6ff" stroke-opacity=".5" stroke-width="1.4"/>
<rect x="30" y="-5" width="54" height="6" rx="3" fill="#b9c6ff" opacity=".45"/>
</g>
<g fill="#fff6cf">${repeat(10, () => `<circle cx="${(50 + rnd() * 200).toFixed(0)}" cy="${(40 + rnd() * 210).toFixed(0)}" r="${(rnd() * 1.8 + 0.6).toFixed(1)}" opacity="${(rnd() * 0.6 + 0.3).toFixed(1)}"/>`)}</g>
</g>`;
};
