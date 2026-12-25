/** Lanes: a neon note highway in perspective, gems sliding down four lanes and one bursting as it is hit on the line. */
export default ({ rnd, repeat }) => {
  const w = (y) => (80 * (y - 16)) / 384, X = (l, y) => (150 + (l - 2) * w(y)).toFixed(1);
  const cols = [["#ff6ad5", "#a8168a"], ["#7df9ff", "#0f7f9c"], ["#ffd166", "#c0621a"], ["#b79bff", "#4a28c0"]];
  const quad = (l, y0, y1, inset = 0.12) => `M${X(l + inset, y0)},${y0.toFixed(1)} L${X(l + 1 - inset, y0)},${y0.toFixed(1)} L${X(l + 1 - inset, y1)},${y1.toFixed(1)} L${X(l + inset, y1)},${y1.toFixed(1)} Z`;
  const gem = (l, y, hit) => { const h = w(y) * 0.42, c = cols[l]; return `<path d="${quad(l, y - h * 4.2, y - h / 2, 0.3)}" fill="url(#lanes-t${l})"/>
<path d="${quad(l, y - h / 2 + h * 0.3, y + h / 2 + h * 0.3)}" fill="${c[1]}"/><path d="${quad(l, y - h / 2, y + h / 2)}" fill="${hit ? "#fff" : `url(#lanes-g${l})`}" stroke="#fff" stroke-width="${(w(y) / 34).toFixed(1)}" stroke-linejoin="round"/>
<path d="M${X(l + 0.24, y - h * 0.22)},${(y - h * 0.22).toFixed(1)} L${X(l + 0.76, y - h * 0.22)},${(y - h * 0.22).toFixed(1)}" stroke="#fff" stroke-width="${(w(y) / 22).toFixed(1)}" stroke-linecap="round" opacity=".85"/>`; };
  const hy = 258;
  return `<defs>
<linearGradient id="lanes-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b0208c"/><stop offset=".16" stop-color="#4a1080"/><stop offset=".5" stop-color="#170838"/><stop offset="1" stop-color="#06031a"/></linearGradient>
<radialGradient id="lanes-sun" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".25" stop-color="#ff8fe0" stop-opacity=".7"/><stop offset="1" stop-color="#ff3fc0" stop-opacity="0"/></radialGradient>
<linearGradient id="lanes-road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1478"/><stop offset=".6" stop-color="#150a3c"/><stop offset="1" stop-color="#0a0524"/></linearGradient>
<radialGradient id="lanes-hit" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".35" stop-color="#7df9ff" stop-opacity=".6"/><stop offset="1" stop-color="#7df9ff" stop-opacity="0"/></radialGradient>
${cols.map((c, l) => `<linearGradient id="lanes-g${l}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient><linearGradient id="lanes-t${l}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[0]}" stop-opacity="0"/><stop offset="1" stop-color="${c[0]}" stop-opacity=".6"/></linearGradient>`).join("")}
<filter id="lanes-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="6"/></filter>
</defs>
<g id="lanes-bg">
<rect width="300" height="400" fill="url(#lanes-sky)"/>
<circle cx="150" cy="20" r="120" fill="url(#lanes-sun)"/>
${repeat(40, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#ffe1fb" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
<g stroke="#ff9be8" stroke-linecap="round">${repeat(14, (i) => { const s = i % 2 ? 1 : -1, y = 60 + rnd() * 300, d = w(y) * 2.3 + 8 + rnd() * 30; return `<path d="M${(150 + s * d).toFixed(0)},${y.toFixed(0)} l${(s * (y - 16) * 0.09).toFixed(1)},${((y - 16) * 0.16).toFixed(1)}" stroke-width="${(rnd() * 1.6 + 0.6).toFixed(1)}" opacity="${(rnd() * 0.3 + 0.12).toFixed(2)}"/>`; })}</g>
</g>
<g id="lanes-mid">
<path d="M${X(0, 24)},24 L${X(4, 24)},24 L${X(4, 400)},400 L${X(0, 400)},400 Z" fill="url(#lanes-road)"/>
<g stroke="#b79bff" stroke-width="1">${repeat(11, (i) => { const y = 24 + 376 * Math.pow((i + 1) / 11, 1.9); return `<path d="M${X(0, y)},${y.toFixed(1)} L${X(4, y)},${y.toFixed(1)}" opacity="${(0.1 + i * 0.012).toFixed(2)}"/>`; })}</g>
${repeat(5, (l) => `<path d="M${X(l, 24)},24 L${X(l, 400)},400" stroke="${l % 4 ? "#b79bff" : "#ff8fe0"}" stroke-width="${l % 4 ? 1.2 : 3}" opacity="${l % 4 ? 0.5 : 0.95}"/>`)}
<path d="M${X(0, 24)},24 L${X(0, 400)},400 M${X(4, 24)},24 L${X(4, 400)},400" stroke="#ff6ad5" stroke-width="9" opacity=".22"/>
<path d="${quad(1, 24, hy, 0)}" fill="#7df9ff" opacity=".1"/>
</g>
<g id="lanes-hero">
${gem(3, 74)}${gem(0, 96)}${gem(2, 122)}${gem(1, 150)}${gem(3, 176)}${gem(0, 206)}${gem(2, 234)}
<path d="M${X(0, hy)},${hy} L${X(4, hy)},${hy}" stroke="#7df9ff" stroke-width="12" opacity=".45" filter="url(#lanes-blur)"/>
<path d="M${X(-0.12, hy)},${hy} L${X(4.12, hy)},${hy}" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>
${repeat(4, (l) => `<ellipse cx="${X(l + 0.5, hy)}" cy="${hy}" rx="${(w(hy) * 0.4).toFixed(1)}" ry="${(w(hy) * 0.17).toFixed(1)}" fill="#0a0524" stroke="${cols[l][0]}" stroke-width="2.6"/>`)}
<ellipse cx="${X(1.5, hy)}" cy="${hy}" rx="62" ry="48" fill="url(#lanes-hit)"/>
${gem(1, hy, true)}
<g fill="none" stroke="#fff"><ellipse cx="${X(1.5, hy)}" cy="${hy}" rx="38" ry="15" stroke-width="2.6" opacity=".9"/><ellipse cx="${X(1.5, hy)}" cy="${hy}" rx="56" ry="22" stroke-width="1.6" opacity=".5"/></g>
<g stroke="#eaffff" stroke-linecap="round">${repeat(11, (i) => { const a = Math.PI * (1.05 + i * 0.09), x = +X(1.5, hy), r0 = 34, r1 = 50 + (i % 3) * 14; return `<path d="M${(x + Math.cos(a) * r0).toFixed(1)},${(hy + Math.sin(a) * r0).toFixed(1)} L${(x + Math.cos(a) * r1).toFixed(1)},${(hy + Math.sin(a) * r1).toFixed(1)}" stroke-width="${i % 3 ? 2 : 3.2}" opacity="${i % 3 ? 0.6 : 0.95}"/>`; })}</g>
${repeat(10, () => `<circle cx="${(+X(1.5, hy) - 50 + rnd() * 100).toFixed(0)}" cy="${(hy - 20 - rnd() * 70).toFixed(0)}" r="${(rnd() * 2.2 + 0.8).toFixed(1)}" fill="#eaffff" opacity="${(rnd() * 0.6 + 0.35).toFixed(2)}"/>`)}
</g>`;
};
