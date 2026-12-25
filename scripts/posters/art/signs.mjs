/** Signs: 6 ? 3 ? 2 = 20. The × token has just snapped into its slot, the + is dropping into the other. */
export default ({ rnd, repeat }) => {
  const F = `font-family="Arial, Helvetica, sans-serif" font-weight="900" text-anchor="middle"`;
  const D2 = "M1,4 C1,-1 9,-1 9,4 C9,8 1,12 1,16 H9", D0 = "M5,0 C-1,0 -1,16 5,16 C11,16 11,0 5,0Z";
  const block = (x, rot, n) => `<g transform="translate(${x} 176) rotate(${rot})">
<rect x="-31" y="-31" width="62" height="78" rx="14" fill="url(#signs-bd)"/>
<rect x="-31" y="-39" width="62" height="78" rx="14" fill="url(#signs-b)"/>
<rect x="-29.8" y="-37.8" width="59.6" height="75.6" rx="13" fill="none" stroke="#fff" stroke-width="1.8" opacity=".95"/>
<path d="M-31,10 V-24 Q-31,-39 -17,-39 H22Z" fill="#fff" opacity=".22"/>
<text y="22" font-size="60" fill="#12205a" ${F}>${n}</text></g>`;
  const token = (x, y, rot, s, g, sym, o) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" opacity="${o}">
<circle cy="6" r="23" fill="url(#signs-${g}d)"/><circle r="23" fill="url(#signs-${g})"/><circle r="21.6" fill="none" stroke="#fff" stroke-width="1.6" opacity=".75"/>
<path d="${sym}" fill="none" stroke="#fff" stroke-width="6.5" stroke-linecap="round"/>
<path d="M-16,-8 Q-12,-18 0,-19" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/></g>`;
  const lg = (id, a, b, v) => `<linearGradient id="signs-${id}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  return `<defs>
<radialGradient id="signs-sky" cx="50%" cy="42%" r="88%"><stop offset="0" stop-color="#27457f"/><stop offset=".45" stop-color="#101c44"/><stop offset="1" stop-color="#04060f"/></radialGradient>
<radialGradient id="signs-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd0b0" stop-opacity=".95"/><stop offset=".45" stop-color="#ff7a5c" stop-opacity=".35"/><stop offset="1" stop-color="#ff7a5c" stop-opacity="0"/></radialGradient>
${lg("b", "#ffffff", "#bccbff")}${lg("bd", "#6072c4", "#232c70", 1)}${lg("r", "#ffb199", "#f2443f")}${lg("rd", "#a81f2a", "#5a0a18", 1)}${lg("y", "#fff3a6", "#ffa51f")}${lg("yd", "#b8610c", "#5a2a04", 1)}${lg("i", "#55689e", "#28315c")}${lg("id", "#161c3c", "#0a0d20", 1)}
<linearGradient id="signs-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a0" stop-opacity="0"/><stop offset="1" stop-color="#ffe9a0" stop-opacity=".7"/></linearGradient>
<filter id="signs-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="signs-bg">
<rect width="300" height="400" fill="url(#signs-sky)"/>
<g stroke="#b9c9ff" stroke-width="1" opacity=".08">${repeat(11, (i) => `<path d="M${i * 30},0 V400 M0,${i * 40} H300"/>`)}</g>
<g fill="none" stroke="#d2dcff" opacity=".1">${repeat(5, (i) => `<ellipse cx="150" cy="176" rx="${120 + i * 40}" ry="${50 + i * 34}"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#e6ecff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="signs-mid">
<ellipse cx="150" cy="322" rx="122" ry="14" fill="#010208" opacity=".6"/>
${token(58, 66, -18, 0.8, "i", "M-9,0 H9", 0.9)}${token(118, 44, 12, 0.7, "i", "M-9,0 H9 M0,-8 v.1 M0,8 v.1", 0.8)}
<rect x="14" y="204" width="272" height="34" rx="12" fill="#000" opacity=".5" filter="url(#signs-blur)"/>
<rect x="12" y="206" width="276" height="20" rx="10" fill="#070b22"/>
<rect x="12" y="200" width="276" height="20" rx="10" fill="#1a2760" stroke="#8aa2ff" stroke-opacity=".5" stroke-width="1.2"/>
<circle cx="100" cy="176" r="64" fill="url(#signs-halo)"/>
<path d="M182,40 L222,34 L226,170 L176,170Z" fill="url(#signs-beam)" opacity=".5"/>
</g>
<g id="signs-hero">
${block(47, -3, 6)}${block(150, 0, 3)}${block(253, 3, 2)}
<circle cx="201" cy="176" r="23" fill="#060a20"/><circle cx="201" cy="176" r="19" fill="none" stroke="#ffd98a" stroke-width="1.6" stroke-dasharray="4 5" opacity=".8"/>
<g fill="none" stroke="#ffe3d0" stroke-linecap="round">${[1, 2].map((i) => `<circle cx="99" cy="176" r="${25 + i * 8}" stroke-width="${3.4 - i}" opacity="${(0.9 - i * 0.3).toFixed(2)}"/>`).join("")}</g>
${token(99, 174, 0, 1, "r", "M-8,-8 L8,8 M8,-8 L-8,8", 1)}
${repeat(3, (i) => `<circle cx="${203 + (i + 1) * 2}" cy="${108 - (i + 1) * 15}" r="25" fill="#ffd98a" opacity="${(0.22 - i * 0.06).toFixed(2)}"/>`)}
${token(203, 108, -12, 1.12, "y", "M-10,0 H10 M0,-10 V10", 1)}
<g transform="translate(150 262)">
<rect x="-62" y="-21" width="124" height="50" rx="25" fill="#03050f"/>
<rect x="-62" y="-27" width="124" height="50" rx="25" fill="#0c1438" stroke="url(#signs-y)" stroke-width="3.2"/>
<g fill="none" stroke="url(#signs-y)" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round"><path d="M-40,-8 h20 M-40,4 h20" stroke-width="5.5"/><path d="${D2}" transform="translate(-4 -19) scale(2.1)"/><path d="${D0}" transform="translate(22 -19) scale(2.1)"/></g>
<path d="M-50,-10 Q-46,-21 -32,-22" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>
</g>
<path d="M264,96 l3,8 l8,3 l-8,3 l-3,8 l-3,-8 l-8,-3 l8,-3Z" fill="#fff" opacity=".9"/>
${repeat(12, () => `<circle cx="${(30 + rnd() * 240).toFixed(0)}" cy="${(40 + rnd() * 250).toFixed(0)}" r="${(rnd() * 1.8 + 0.6).toFixed(1)}" fill="#fff0d6" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
