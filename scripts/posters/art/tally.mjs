/** Tally: a stream of sum cards (−3, ×2, +7) rushing at you out of the dark, one after another. */
export default ({ rnd, repeat }) => {
  const F = `font-family="Arial, Helvetica, sans-serif" font-weight="900" text-anchor="middle"`;
  const card = (x, y, s, rot, g, label, ink, o) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" opacity="${o}">
<rect x="-70" y="-41" width="140" height="96" rx="18" fill="url(#tally-${g}d)"/>
<rect x="-70" y="-48" width="140" height="96" rx="18" fill="url(#tally-${g})"/>
<rect x="-68.6" y="-46.6" width="137.2" height="93.2" rx="17" fill="none" stroke="#fff" stroke-width="1.8" opacity=".75"/>
<path d="M-70,4 V-30 Q-70,-48 -52,-48 H40Z" fill="#fff" opacity=".3"/>
${label ? `<text y="23" font-size="66" fill="${ink}" ${F}>${label}</text>` : ""}</g>`;
  const lg = (id, a, b) => `<linearGradient id="tally-${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  return `<defs>
<radialGradient id="tally-sky" cx="76%" cy="14%" r="110%"><stop offset="0" stop-color="#ff5fa8"/><stop offset=".3" stop-color="#b3206e"/><stop offset=".65" stop-color="#3d0a3c"/><stop offset="1" stop-color="#0d0316"/></radialGradient>
<radialGradient id="tally-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".35" stop-color="#ffd0e6" stop-opacity=".5"/><stop offset="1" stop-color="#ff7ab8" stop-opacity="0"/></radialGradient>
${lg("w", "#ffffff", "#ffd9c2")}${lg("wd", "#d98a6a", "#7a3420")}${lg("y", "#fff3a6", "#ffb12e")}${lg("yd", "#b8650c", "#6a3004")}${lg("c", "#b6f7ff", "#2ab4e6")}${lg("cd", "#12749f", "#083d5c")}${lg("f", "#ff9ccc", "#c22a7e")}${lg("fd", "#7d1450", "#4a0a30")}
<filter id="tally-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="tally-bg">
<rect width="300" height="400" fill="url(#tally-sky)"/>
<g stroke="#ffd0e6" stroke-linecap="round" opacity=".16">${repeat(26, (i) => { const a = (96 + i * 3.4) * Math.PI / 180, r0 = 60 + rnd() * 120, r1 = r0 + 50 + rnd() * 170; return `<path d="M${(246 + Math.cos(a) * r0).toFixed(0)},${(40 + Math.sin(a) * r0).toFixed(0)} L${(246 + Math.cos(a) * r1).toFixed(0)},${(40 + Math.sin(a) * r1).toFixed(0)}" stroke-width="${(rnd() * 2 + 0.5).toFixed(1)}"/>`; })}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#ffe6f2" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="tally-mid">
<circle cx="258" cy="24" r="96" fill="url(#tally-halo)"/>
<ellipse cx="140" cy="318" rx="118" ry="15" fill="#08010c" opacity=".55"/>
${card(256, 24, 0.16, 14, "f", "", "", 0.7)}${card(248, 36, 0.24, 12, "f", "", "", 0.8)}${card(236, 54, 0.33, 10, "f", "", "", 0.9)}
${card(218, 80, 0.45, 7, "c", "−3", "#08324a", 1)}
<g stroke="#fff" stroke-linecap="round" opacity=".5">${repeat(6, (i) => `<path d="M${238 - i * 22},${58 + i * 34} l${12 + i * 3},${-17 - i * 4}" stroke-width="${1 + i * 0.5}"/>`)}</g>
</g>
<g id="tally-hero">
${card(184, 136, 0.7, 3, "y", "×2", "#5a2a04", 1)}
<ellipse cx="130" cy="250" rx="104" ry="62" fill="#12020f" opacity=".5" filter="url(#tally-blur)"/>
${repeat(3, (i) => `<rect x="-70" y="-48" width="140" height="96" rx="18" transform="translate(${128 + (i + 1) * 6} ${238 - (i + 1) * 8}) rotate(-7) scale(${(1.32 - (i + 1) * 0.03).toFixed(2)})" fill="#fff" opacity="${(0.16 - i * 0.045).toFixed(3)}"/>`)}
${card(128, 238, 1.32, -7, "w", "+7", "#3d0a3c", 1)}
<path d="M48,160 l4,11 l11,4 l-11,4 l-4,11 l-4,-11 l-11,-4 l11,-4Z" fill="#fff"/>
<path d="M262,214 l2.6,7 l7,2.6 l-7,2.6 l-2.6,7 l-2.6,-7 l-7,-2.6 l7,-2.6Z" fill="#fff" opacity=".9"/>
${repeat(14, () => `<circle cx="${(30 + rnd() * 240).toFixed(0)}" cy="${(40 + rnd() * 250).toFixed(0)}" r="${(rnd() * 2 + 0.7).toFixed(1)}" fill="#fff0d6" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
