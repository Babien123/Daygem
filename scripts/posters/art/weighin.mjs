/** Weigh In: a seesaw slams down under 3/4 and flings 70% into the air: three quarters is the bigger one. */
export default ({ rnd, repeat }) => {
  const F = `font-family="Arial, Helvetica, sans-serif" font-weight="900" text-anchor="middle"`;
  const block = (x, y, w, h, rot, g, label, fs, ink) => `<g transform="translate(${x} ${y}) rotate(${rot})">
<rect x="${-w / 2}" y="${-h + 9}" width="${w}" height="${h}" rx="15" fill="url(#weighin-${g}d)"/>
<rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" rx="15" fill="url(#weighin-${g})"/>
<rect x="${-w / 2 + 1.2}" y="${-h + 1.2}" width="${w - 2.4}" height="${h - 2.4}" rx="14" fill="none" stroke="#fff" stroke-width="1.8" opacity=".8"/>
<path d="M${-w / 2},${-h * 0.35} V${-h + 15} Q${-w / 2},${-h} ${-w / 2 + 15},${-h} H${w * 0.3}Z" fill="#fff" opacity=".28"/>
<text y="${(-h / 2 + fs * 0.36).toFixed(1)}" font-size="${fs}" fill="${ink}" ${F}>${label}</text></g>`;
  const lg = (id, a, b, v) => `<linearGradient id="weighin-${id}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  return `<defs>
<radialGradient id="weighin-sky" cx="42%" cy="40%" r="90%"><stop offset="0" stop-color="#e2553a"/><stop offset=".4" stop-color="#8a1c2c"/><stop offset=".78" stop-color="#2e0818"/><stop offset="1" stop-color="#0e0309"/></radialGradient>
<radialGradient id="weighin-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff6b0" stop-opacity=".95"/><stop offset=".45" stop-color="#ffd24a" stop-opacity=".35"/><stop offset="1" stop-color="#ffd24a" stop-opacity="0"/></radialGradient>
${lg("a", "#fffbd6", "#ffb52e")}${lg("ad", "#b8610c", "#5a2a04", 1)}${lg("b", "#b6f7ff", "#2a9fd6")}${lg("bd", "#12648f", "#08324e", 1)}${lg("plank", "#fff6e6", "#d9b08a", 1)}${lg("pd", "#8a5a3c", "#3d1e10", 1)}${lg("fulc", "#5a6072", "#15171f")}
<filter id="weighin-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="weighin-bg">
<rect width="300" height="400" fill="url(#weighin-sky)"/>
<g fill="none" stroke="#ffc9b0" opacity=".11">${repeat(6, (i) => `<ellipse cx="150" cy="300" rx="${60 + i * 40}" ry="${(60 + i * 40) * 0.28}"/>`)}</g>
<g stroke="#ffd9c4" stroke-linecap="round" opacity=".15">${repeat(14, () => { const x = (20 + rnd() * 260).toFixed(0); return `<path d="M${x},${(rnd() * 300).toFixed(0)} v${(20 + rnd() * 60).toFixed(0)}" stroke-width="${(rnd() * 1.6 + 0.5).toFixed(1)}"/>`; })}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#ffe9dc" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="weighin-mid">
<circle cx="84" cy="176" r="118" fill="url(#weighin-halo)" opacity=".85"/>
<ellipse cx="150" cy="300" rx="124" ry="15" fill="#080104" opacity=".65"/>
<path d="M150,236 L186,296 H114Z" fill="#050104" opacity=".5" transform="translate(5 6)"/>
<path d="M150,236 L186,296 H114Z" fill="url(#weighin-fulc)" stroke="#8d94a8" stroke-width="1.2" stroke-linejoin="round"/>
<path d="M150,239 L121,293" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".6"/>
<g fill="none" stroke="#fff" stroke-linecap="round">${repeat(4, (i) => `<path d="M${218 + i * 14},${222 - i * 4} Q${224 + i * 15},${180 - i * 8} ${216 + i * 16},${150 - i * 10}" stroke-width="${3.4 - i * 0.6}" opacity="${(0.4 - i * 0.08).toFixed(2)}"/>`)}</g>
</g>
<g id="weighin-hero">
<g transform="rotate(-12 150 236)">
<rect x="26" y="232" width="248" height="14" rx="7" fill="#050104" opacity=".5" filter="url(#weighin-blur)" transform="translate(0 12)"/>
<rect x="24" y="230" width="252" height="19" rx="8" fill="url(#weighin-pd)"/>
<rect x="24" y="224" width="252" height="16" rx="8" fill="url(#weighin-plank)"/>
<path d="M32,227.5 H250" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
<circle cx="150" cy="236" r="7" fill="#15171f" stroke="#cfd6e2" stroke-width="2"/>
</g>
${block(74, 249, 96, 92, -12, "a", "3/4", 44, "#5a2a04")}
${repeat(3, (i) => `<rect x="-39" y="-74" width="78" height="74" rx="15" transform="translate(${226 - (i + 1) * 2} ${150 + (i + 1) * 14}) rotate(${14 - (i + 1) * 5})" fill="#9fe9ff" opacity="${(0.2 - i * 0.055).toFixed(3)}"/>`)}
${block(226, 150, 78, 74, 14, "b", "70%", 30, "#08324e")}
<g stroke="#fff6cf" stroke-linecap="round" stroke-width="3">${repeat(5, (i) => `<path d="M${16 + i * 13},${282 + (i % 2) * 4 - i * 2} l${-5 + i * 2.5},${-9 - (i % 2) * 6}" opacity="${i % 2 ? 0.9 : 0.6}"/>`)}</g>
<path d="M134,92 l4,11 l11,4 l-11,4 l-4,11 l-4,-11 l-11,-4 l11,-4Z" fill="#fff"/>
<path d="M272,92 l2.6,7 l7,2.6 l-7,2.6 l-2.6,7 l-2.6,-7 l-7,-2.6 l7,-2.6Z" fill="#fff" opacity=".9"/>
${repeat(14, () => `<circle cx="${(30 + rnd() * 240).toFixed(0)}" cy="${(40 + rnd() * 250).toFixed(0)}" r="${(rnd() * 1.8 + 0.6).toFixed(1)}" fill="#fff3c2" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
