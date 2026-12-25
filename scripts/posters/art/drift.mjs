/** Drift: a light threads the gap of a falling gate, its trail weaving through the gates already passed. */
export default ({ rnd, repeat }) => {
  const gate = (y, gx, gap, c1, c2, c3, k) => {
    const h = 20 * k, xl = gx - gap / 2, xr = gx + gap / 2, r = h / 2;
    const bar = (x, w) => `<rect x="${x}" y="${y + 7 * k}" width="${w}" height="${h}" rx="${r}" fill="#1a0320" opacity=".55"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c2}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#drift-bar)"/><rect x="${x + 4}" y="${(y + 2.5 * k).toFixed(1)}" width="${w - 8}" height="${(3.4 * k).toFixed(1)}" rx="1.7" fill="#fff" opacity=".55"/>`;
    return `<rect x="-20" y="${y - 6}" width="340" height="${h + 12}" fill="${c1}" opacity=".3" filter="url(#drift-blur)"/>${bar(-30, xl + 30)}${bar(xr, 330 - xr)}<circle cx="${xl - r}" cy="${y + r}" r="${(r * 0.55).toFixed(1)}" fill="${c3}"/><circle cx="${xr + r}" cy="${y + r}" r="${(r * 0.55).toFixed(1)}" fill="${c3}"/>`;
  };
  const trail = "M150,196 C150,236 214,232 214,276 C214,318 96,330 96,400";
  return `<defs>
<radialGradient id="drift-sky" cx="50%" cy="48%" r="85%"><stop offset="0" stop-color="#a01f6e"/><stop offset=".5" stop-color="#4a0b46"/><stop offset="1" stop-color="#12031c"/></radialGradient>
<linearGradient id="drift-bar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#1a0330" stop-opacity=".55"/></linearGradient>
<radialGradient id="drift-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff6c9" stop-opacity=".95"/><stop offset=".3" stop-color="#ffc24d" stop-opacity=".55"/><stop offset="1" stop-color="#ff8a3c" stop-opacity="0"/></radialGradient>
<radialGradient id="drift-orb" cx="36%" cy="30%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#ffeaa0"/><stop offset="1" stop-color="#ff9d2e"/></radialGradient>
<linearGradient id="drift-tr" x1="0" y1="196" x2="0" y2="400" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff3bf"/><stop offset=".5" stop-color="#ffb84d" stop-opacity=".75"/><stop offset="1" stop-color="#ff7a3c" stop-opacity=".1"/></linearGradient>
<filter id="drift-blur" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<g id="drift-bg">
<rect width="300" height="400" fill="url(#drift-sky)"/>
<g stroke="#ffb3e0" opacity=".1">${repeat(9, (i) => `<path d="M${i * 37.5},0 V400"/>`)}</g>
<g stroke="#ffd0ee" stroke-linecap="round">${repeat(30, () => `<path d="M${(rnd() * 300).toFixed(0)},${(rnd() * 380).toFixed(0)} v${(-(rnd() * 46 + 10)).toFixed(0)}" stroke-width="${(rnd() * 1.6 + 0.5).toFixed(1)}" opacity="${(rnd() * 0.24 + 0.05).toFixed(2)}"/>`)}</g>
${repeat(26, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#ffe3f4" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="drift-mid">
${gate(44, 92, 62, "#6ad6ff", "#3c8fe8", "#d5f4ff", 0.8)}
${gate(316, 190, 100, "#c08cff", "#7d4fe0", "#ecdcff", 1.25)}
<g stroke="#e9d2ff" stroke-linecap="round" opacity=".4">${repeat(12, (i) => `<path d="M${10 + i * 26},${30 - (i % 3) * 8} v${-14 - (i % 2) * 10}" stroke-width="1.4"/>`)}</g>
</g>
<g id="drift-hero">
${gate(178, 150, 76, "#b78cff", "#8a5cf0", "#f3e6ff", 1.05)}
<g stroke="#fff" stroke-linecap="round" opacity=".55">${repeat(14, (i) => `<path d="M${6 + i * 22 + (i > 5 ? 0 : 0)},${170 - (i % 3) * 7} v${-16 - (i % 2) * 14}" stroke-width="1.6" opacity="${i > 4 && i < 8 ? 0 : 0.7}"/>`)}</g>
<g fill="none" stroke-linecap="round"><path d="${trail}" stroke="#ffb84d" stroke-width="30" opacity=".22" filter="url(#drift-blur)"/><path d="${trail}" stroke="url(#drift-tr)" stroke-width="15" opacity=".8"/><path d="${trail}" stroke="#fffbe6" stroke-width="4" opacity=".9"/></g>
<circle cx="150" cy="188" r="70" fill="url(#drift-halo)"/>
<circle cx="150" cy="188" r="19" fill="url(#drift-orb)"/>
<circle cx="144" cy="181" r="5.5" fill="#fff"/>
<g stroke="#fff6c9" stroke-linecap="round" stroke-width="2">${repeat(8, (i) => { const a = Math.PI + (i + 0.5) * Math.PI / 8; return `<path d="M${(150 + Math.cos(a) * 29).toFixed(1)},${(188 + Math.sin(a) * 29).toFixed(1)} L${(150 + Math.cos(a) * (38 + (i % 2) * 9)).toFixed(1)},${(188 + Math.sin(a) * (38 + (i % 2) * 9)).toFixed(1)}" opacity="${i % 2 ? 0.9 : 0.5}"/>`; })}</g>
${repeat(9, () => `<circle cx="${(150 + (rnd() - 0.5) * 90).toFixed(0)}" cy="${(215 + rnd() * 80).toFixed(0)}" r="${(rnd() * 2 + 0.8).toFixed(1)}" fill="#ffe9a8" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
