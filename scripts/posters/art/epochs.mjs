/** Epochs: a brass-framed 3 x 3 board of professions by centuries; a golden nameplate drops into the centre square. */
export default ({ rnd, repeat }) => {
  const C = 54, G = 6, gx = 100, gy = 92;
  const cx = (c) => gx + c * (C + G), cy = (r) => gy + r * (C + G);
  const filled = { "0-1": 1, "1-0": 1, "2-2": 1, "0-2": 1 };
  const icons = [
    `<ellipse cx="-6" cy="9" rx="7" ry="5.4" transform="rotate(-20 -6 9)"/><rect x="-1" y="-14" width="3" height="23"/><path d="M2,-14 C12,-12 14,-4 10,2 C10,-4 6,-6 2,-6Z"/>`,
    `<path d="M-5,-14 h10 v3 h-2 v8 l10,15 a3,3 0 0 1 -3,4 h-20 a3,3 0 0 1 -3,-4 l10,-15 v-8 h-2Z"/>`,
    `<path d="M-12,14 C-10,-2 2,-14 13,-15 C13,-3 5,8 -7,10 L-11,15Z"/>`,
  ];
  const plate = (g, stroke, ink) => `<rect width="${C}" height="${C}" rx="9" fill="url(#epochs-${g})" stroke="${stroke}" stroke-width="1.5"/><path d="M9,2.2 h28" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".85"/><g fill="${ink}"><circle cx="27" cy="19" r="8" opacity=".75"/><rect x="9" y="33" width="36" height="5" rx="2.5" opacity=".7"/><rect x="15" y="42" width="24" height="4" rx="2" opacity=".45"/></g>`;
  return `<defs>
<radialGradient id="epochs-sky" cx="52%" cy="40%" r="90%"><stop offset="0" stop-color="#3a63d8"/><stop offset=".45" stop-color="#182a80"/><stop offset="1" stop-color="#060a28"/></radialGradient>
<radialGradient id="epochs-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe08a" stop-opacity=".85"/><stop offset=".5" stop-color="#ffb04a" stop-opacity=".22"/><stop offset="1" stop-color="#ffb04a" stop-opacity="0"/></radialGradient>
<linearGradient id="epochs-board" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22306e"/><stop offset="1" stop-color="#0a0e30"/></linearGradient>
<linearGradient id="epochs-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b8"/><stop offset=".4" stop-color="#e0a040"/><stop offset="1" stop-color="#7a4612"/></linearGradient>
<linearGradient id="epochs-green" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8af0c8"/><stop offset="1" stop-color="#16886a"/></linearGradient>
<linearGradient id="epochs-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff8cc"/><stop offset=".45" stop-color="#ffd04a"/><stop offset="1" stop-color="#e88a1a"/></linearGradient>
<linearGradient id="epochs-tab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a86f0"/><stop offset="1" stop-color="#2c3ea8"/></linearGradient>
<filter id="epochs-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="epochs-bg">
<rect width="300" height="400" fill="url(#epochs-sky)"/>
<g fill="none" stroke="#b4c8ff" stroke-width=".8" opacity=".16">${repeat(8, (i) => `<circle cx="150" cy="176" r="${50 + i * 26}"/>`)}</g>
<g stroke="#b4c8ff" stroke-linecap="round" opacity=".14">${repeat(12, (i) => `<path d="M${(rnd() * 240).toFixed(0)},${14 + i * 33} h${(30 + rnd() * 90).toFixed(0)}" stroke-width="${(rnd() * 1.4 + 0.5).toFixed(1)}"/>`)}</g>
${repeat(28, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#e0e8ff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="epochs-mid" transform="rotate(-4 150 170)">
<rect x="26" y="40" width="258" height="246" rx="18" fill="#02030f" opacity=".55" transform="translate(7 12)"/>
<rect x="24" y="38" width="262" height="250" rx="19" fill="url(#epochs-brass)"/>
<rect x="28" y="42" width="254" height="242" rx="16" fill="url(#epochs-board)"/>
<path d="M44,39.500 h150" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".8"/>
${repeat(3, (c) => `<rect x="${cx(c)}" y="54" width="${C}" height="28" rx="8" fill="url(#epochs-tab)" stroke="#c8d4ff" stroke-width="1"/>`)}
<text font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="13" fill="#fff" text-anchor="middle">${["XVII", "XVIII", "XIX"].map((t, c) => `<tspan x="${cx(c) + C / 2}" y="73">${t}</tspan>`).join("")}</text>
${repeat(3, (r) => `<rect x="38" y="${cy(r)}" width="${C}" height="${C}" rx="9" fill="#2c3ea8" stroke="#c8d4ff" stroke-width="1" opacity=".9"/><g transform="translate(65 ${cy(r) + 27})" fill="#fff0c0">${icons[r]}</g>`)}
${repeat(9, (k) => { const r = Math.floor(k / 3), c = k % 3; return filled[`${r}-${c}`] ? `<g transform="translate(${cx(c)} ${cy(r)})">${plate("green", "#d8fff0", "#0a4a3a")}</g>` : `<rect x="${cx(c)}" y="${cy(r)}" width="${C}" height="${C}" rx="9" fill="#050720" stroke="${k === 4 ? "#ffd76a" : "#6a7ad0"}" stroke-width="${k === 4 ? 1.8 : 1}" ${k === 4 ? "" : 'stroke-dasharray="4 5" '}opacity="${k === 4 ? 1 : 0.8}"/>`; })}
<rect x="${cx(1) + 6}" y="${cy(1) + 8}" width="${C - 10}" height="${C - 10}" rx="8" fill="#ffc94a" opacity=".3"/>
</g>
<g id="epochs-hero">
<circle cx="190" cy="158" r="92" fill="url(#epochs-halo)"/>
${repeat(5, (i) => `<rect x="${(170 + i * 8).toFixed(0)}" y="${(112 - i * 13).toFixed(0)}" width="60" height="60" rx="10" fill="#ffd76a" opacity="${(0.18 - i * 0.033).toFixed(3)}" transform="rotate(${-10 - i * 3} 200 140)"/>`)}
<g transform="translate(160 128) rotate(-12) scale(1.2)">
<rect width="${C}" height="${C}" rx="9" fill="#ffb020" opacity=".9" filter="url(#epochs-blur)"/>
<rect width="${C}" height="${C}" rx="9" fill="#040618" opacity=".5" transform="translate(6 12)"/>
<rect y="4" width="${C}" height="${C}" rx="9" fill="#8a4a08"/>
${plate("gold", "#fffbe0", "#6a3606")}
</g>
<g stroke="#fff6cf" stroke-linecap="round" stroke-width="2.4"><path d="M236,112 l11,-8 M240,130 l14,-1 M224,98 l5,-12 M150,112 l-10,-8"/></g>
${repeat(12, () => `<circle cx="${(140 + rnd() * 130).toFixed(0)}" cy="${(40 + rnd() * 130).toFixed(0)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#fff3c0" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
