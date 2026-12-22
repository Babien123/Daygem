/** Turncoat: a green board of black and white discs, one trapped disc spinning in the air as it flips from black to white. */
export default ({ rnd, repeat }) => {
  const A = 33, Bk = 21, X0 = 150, Y0 = 98;
  const P = (c, r, z = 0) => [X0 + (c - r) * A, Y0 + (c + r) * Bk - z];
  const S = (c, r, z) => P(c, r, z).map((n) => n.toFixed(1)).join(",");
  const disc = (c, r, t) => { const [x, y] = P(c + 0.5, r + 0.5), w = t === "w"; return `<ellipse cx="${x}" cy="${y + 10}" rx="25" ry="15" fill="#021008" opacity=".55"/>
<path d="M${x - 23},${y - 3} v6 a23,14.5 0 0 0 46,0 v-6Z" fill="${w ? "#16181f" : "#e9ecf2"}"/>
<path d="M${x - 23},${y - 7} v4 a23,14.5 0 0 0 46,0 v-4Z" fill="${w ? "#aab0bf" : "#050608"}"/>
<ellipse cx="${x}" cy="${y - 7}" rx="23" ry="14.5" fill="url(#turncoat-${t})"/>
<path d="M${x - 19},${y - 11} a23,14.5 0 0 1 21,-9" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="${w ? 0.9 : 0.6}"/>`; };
  const cells = [[0, 0, "k"], [1, 0, "w"], [2, 0, "k"], [0, 1, "w"], [1, 1, "w"], [3, 1, "w"], [0, 2, "k"], [1, 2, "k"], [2, 2, "w"], [1, 3, "w"], [2, 3, "k"], [3, 3, "k"]].sort((a, b) => a[0] + a[1] - b[0] - b[1]);
  const [fx, fy] = P(2.5, 1.5), [gx, gy] = P(1.5, 1.5), [rx, ry] = P(3.5, 2.5);
  return `<defs>
<radialGradient id="turncoat-sky" cx="50%" cy="38%" r="85%"><stop offset="0" stop-color="#27a06e"/><stop offset=".5" stop-color="#0d4f36"/><stop offset="1" stop-color="#03140d"/></radialGradient>
<linearGradient id="turncoat-felt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4fd697"/><stop offset=".5" stop-color="#1f9a63"/><stop offset="1" stop-color="#0b5a3a"/></linearGradient>
<radialGradient id="turncoat-w" cx="34%" cy="28%" r="85%"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#e6e9f0"/><stop offset="1" stop-color="#b3b8c6"/></radialGradient>
<radialGradient id="turncoat-k" cx="34%" cy="28%" r="85%"><stop offset="0" stop-color="#6a7086"/><stop offset=".5" stop-color="#23262f"/><stop offset="1" stop-color="#07080b"/></radialGradient>
<radialGradient id="turncoat-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#f4fff0" stop-opacity=".85"/><stop offset=".4" stop-color="#b8ffd0" stop-opacity=".3"/><stop offset="1" stop-color="#b8ffd0" stop-opacity="0"/></radialGradient>
<linearGradient id="turncoat-rock" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b9bfcc"/><stop offset=".5" stop-color="#6c7282"/><stop offset="1" stop-color="#2c303a"/></linearGradient>
<filter id="turncoat-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="turncoat-bg">
<rect width="300" height="400" fill="url(#turncoat-sky)"/>
<g fill="none" stroke="#b5ffd9" opacity=".1">${repeat(8, (i) => `<ellipse cx="150" cy="184" rx="${70 + i * 34}" ry="${42 + i * 21}"/>`)}</g>
<path d="M0,0 L120,0 L210,400 L20,400Z" fill="#c8ffe0" opacity=".05"/>
<g stroke="#d6ffea" stroke-linecap="round">${repeat(12, () => `<path d="M${(rnd() * 300).toFixed(0)},${(rnd() * 380).toFixed(0)} v${(8 + rnd() * 30).toFixed(0)}" stroke-width="${(rnd() * 1.2 + 0.4).toFixed(1)}" opacity="${(rnd() * 0.14 + 0.04).toFixed(2)}"/>`)}</g>
${repeat(18, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#e2fff0" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="turncoat-mid">
<ellipse cx="150" cy="300" rx="140" ry="26" fill="#010a06" opacity=".35"/><ellipse cx="150" cy="298" rx="118" ry="20" fill="#010a06" opacity=".4"/>
<path d="M${S(0, 4)} L${S(4, 4)} L${S(4, 0)} v18 L${S(4, 4, -18)} L${S(0, 4, -18)}Z" fill="#06301f"/>
<path d="M${S(0, 4)} L${S(4, 4)} v18 L${S(0, 4, -18)}Z" fill="#0e5c3c"/>
<path d="M${S(0, 4, -5)} L${S(4, 4, -5)} L${S(4, 0, -5)}" fill="none" stroke="#7dffc0" stroke-width="1" opacity=".35"/>
<path d="M${S(0, 0)} L${S(4, 0)} L${S(4, 4)} L${S(0, 4)}Z" fill="url(#turncoat-felt)"/>
${repeat(16, (i) => { const c = i % 4, r = (i - c) / 4; return (c + r) % 2 ? "" : `<path d="M${S(c, r)} L${S(c + 1, r)} L${S(c + 1, r + 1)} L${S(c, r + 1)}Z" fill="#fff" opacity=".07"/>`; })}
<g stroke="#04321f" stroke-width="1.6" opacity=".6">${repeat(3, (i) => `<path d="M${S(i + 1, 0)} L${S(i + 1, 4)} M${S(0, i + 1)} L${S(4, i + 1)}"/>`)}</g>
<path d="M${S(0, 4)} L${S(0, 0)} L${S(4, 0)}" fill="none" stroke="#d6ffea" stroke-width="2" opacity=".85"/>
<path d="M${S(0, 4)} L${S(4, 4)} L${S(4, 0)}" fill="none" stroke="#b5ffd9" stroke-width="1" opacity=".4"/>
</g>
<g id="turncoat-hero">
<ellipse cx="${gx}" cy="${gy}" rx="31" ry="19.5" fill="#eafff2" fill-opacity=".35" stroke="#fff" stroke-width="2" opacity=".85"/>
${cells.slice(0, 9).map((c) => disc(...c)).join("")}
<g transform="translate(${rx} ${ry - 3})"><ellipse cy="10" rx="24" ry="12" fill="#021008" opacity=".55"/><path d="M-19,2 L-12,-14 L4,-19 L18,-8 L20,6 L8,13 L-10,12Z" fill="url(#turncoat-rock)"/><path d="M-12,-14 L4,-19 L1,-4 L-8,-1Z" fill="#fff" opacity=".3"/><path d="M1,-4 L18,-8 L20,6 L8,13Z" fill="#000" opacity=".22"/></g>
${cells.slice(9).map((c) => disc(...c)).join("")}
<ellipse cx="${fx}" cy="${fy}" rx="18" ry="10" fill="#021008" opacity=".5"/>
<circle cx="${fx}" cy="${fy - 52}" r="76" fill="url(#turncoat-halo)"/>
<g transform="translate(${fx} ${fy - 54})">
<g fill="none" stroke="#fff" stroke-linecap="round"><path d="M-48,-16 q-12,18 -2,38" stroke-width="2.6" opacity=".85"/><path d="M48,-20 q12,18 2,38" stroke-width="2.6" opacity=".85"/><path d="M-60,-8 q-7,10 -3,22" stroke-width="1.4" opacity=".5"/><path d="M60,-12 q7,10 3,22" stroke-width="1.4" opacity=".5"/></g>
<g transform="rotate(-24)"><ellipse rx="18" ry="37" fill="#fff" opacity=".5" filter="url(#turncoat-blur)"/>
<ellipse cx="7" rx="15" ry="36" fill="#07080b"/><ellipse cx="3" rx="15" ry="36" fill="#3a3f4e"/>
<ellipse cx="-2" rx="15" ry="36" fill="#b3b8c6"/><ellipse cx="-5" rx="15" ry="36" fill="url(#turncoat-w)"/>
<ellipse cx="-5" rx="9.5" ry="25" fill="none" stroke="#aab0bf" stroke-width="1" opacity=".6"/>
<path d="M-17,-14 a15,36 0 0 1 9,-21" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></g>
</g>
<g stroke="#fff" stroke-linecap="round" opacity=".8"><path d="M${fx - 8},${fy - 8} v-9 M${fx + 8},${fy - 6} v-12 M${fx},${fy - 2} v-7" stroke-width="1.6"/></g>
<g fill="#fff"><path d="M238,84 l3,10 l10,3 l-10,3 l-3,10 l-3,-10 l-10,-3 l10,-3Z"/><path d="M58,120 l2,7 l7,2 l-7,2 l-2,7 l-2,-7 l-7,-2 l7,-2Z" opacity=".8"/></g>
${repeat(9, () => `<circle cx="${(40 + rnd() * 220).toFixed(0)}" cy="${(40 + rnd() * 120).toFixed(0)}" r="${(rnd() * 1.8 + 0.6).toFixed(1)}" fill="#f1fff6" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
