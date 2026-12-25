/** Mirrors: two lasers snapping round glass mirrors inside a dark box, each landing on its own ring. */
export default ({ rnd, repeat }) => {
  const S = 50, X0 = 50, Y0 = 68;
  const cx = (c) => X0 + c * S + S / 2, cy = (r) => Y0 + r * S + S / 2;
  const pink = `M${X0 - 22},${cy(1)} H${cx(1)} V${cy(3)} H${cx(3)} V${Y0 - 20}`;
  const cyan = `M${X0 + 4 * S + 22},${cy(2)} H${cx(2)} V${cy(0)} H${X0 - 20}`;
  const beam = (d, a, b) => `<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${d}" stroke="${a}" stroke-width="22" opacity=".12"/><path d="${d}" stroke="${a}" stroke-width="12" opacity=".28"/><path d="${d}" stroke="${a}" stroke-width="6"/><path d="${d}" stroke="${b}" stroke-width="2.2"/></g>`;
  const mirror = (c, r, m) => { const x = cx(c), y = cy(r), d = 19, s = m === "/" ? -1 : 1; return `<g transform="translate(${x} ${y}) rotate(${45 * s})"><rect x="-22" y="-2" width="48" height="9" rx="4" fill="#020108" opacity=".6"/><rect x="-25" y="-5.5" width="50" height="11" rx="4.5" fill="url(#mirrors-glass)" stroke="#fff" stroke-width="1.2"/><rect x="-21" y="-3.6" width="30" height="2.4" rx="1.2" fill="#fff" opacity=".9"/></g>`; };
  const flare = (c, r, col) => `<circle cx="${cx(c)}" cy="${cy(r)}" r="26" fill="url(#mirrors-${col})"/><circle cx="${cx(c)}" cy="${cy(r)}" r="4.5" fill="#fff"/>`;
  return `<defs>
<radialGradient id="mirrors-sky" cx="50%" cy="40%" r="95%"><stop offset="0" stop-color="#2a2470"/><stop offset=".45" stop-color="#100c38"/><stop offset="1" stop-color="#03020c"/></radialGradient>
<linearGradient id="mirrors-box" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1c1a44"/><stop offset="1" stop-color="#06050f"/></linearGradient>
<linearGradient id="mirrors-glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#b9d6ff"/><stop offset="1" stop-color="#5a6ad0"/></linearGradient>
<radialGradient id="mirrors-p" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".3" stop-color="#ff5fa8" stop-opacity=".6"/><stop offset="1" stop-color="#ff5fa8" stop-opacity="0"/></radialGradient>
<radialGradient id="mirrors-c" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".3" stop-color="#3fe0ff" stop-opacity=".6"/><stop offset="1" stop-color="#3fe0ff" stop-opacity="0"/></radialGradient>
<filter id="mirrors-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="11"/></filter>
</defs>
<g id="mirrors-bg">
<rect width="300" height="400" fill="url(#mirrors-sky)"/>
<g stroke="#9aa0ff" stroke-linecap="round" opacity=".13">${repeat(18, (i) => `<path d="M${(rnd() * 260).toFixed(0)},${8 + i * 22} l${(30 + rnd() * 70).toFixed(0)},-${(6 + rnd() * 8).toFixed(0)}" stroke-width="${(rnd() * 1.4 + 0.5).toFixed(1)}"/>`)}</g>
${repeat(34, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#e6e3ff" opacity="${(rnd() * 0.45 + 0.08).toFixed(2)}"/>`)}
</g>
<g id="mirrors-mid" transform="rotate(-8 150 170)">
<rect x="${X0 - 6}" y="${Y0 + 8}" width="${4 * S + 16}" height="${4 * S + 16}" rx="22" fill="#010006" opacity=".75" filter="url(#mirrors-blur)"/>
<path d="${pink}" fill="none" stroke="#ff3f98" stroke-width="30" opacity=".3" filter="url(#mirrors-blur)"/>
<rect x="${X0 - 10}" y="${Y0 - 4}" width="${4 * S + 20}" height="${4 * S + 20}" rx="20" fill="#05040f"/>
<rect x="${X0 - 10}" y="${Y0 - 10}" width="${4 * S + 20}" height="${4 * S + 20}" rx="20" fill="url(#mirrors-box)" stroke="#6a6ad0" stroke-width="1.4"/>
<path d="M${X0 - 9},${Y0 + 16} v-6 a19,19 0 0 1 19,-19 h${4 * S - 40}" fill="none" stroke="#d6d9ff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
<g stroke="#8a8cff" stroke-width="1" opacity=".22">${repeat(3, (i) => `<path d="M${X0 + (i + 1) * S},${Y0} v${4 * S} M${X0},${Y0 + (i + 1) * S} h${4 * S}"/>`)}</g>
</g>
<g id="mirrors-hero" transform="rotate(-8 150 170)">
${beam(cyan, "#22c8f0", "#e6fbff")}
${beam(pink, "#ff3f98", "#fff0f6")}
${mirror(2, 2, "\\")}${mirror(2, 0, "\\")}${mirror(1, 1, "\\")}${mirror(1, 3, "\\")}${mirror(3, 3, "/")}${mirror(3, 1, "/")}${mirror(0, 3, "/")}
${flare(2, 2, "c")}${flare(2, 0, "c")}${flare(1, 1, "p")}${flare(1, 3, "p")}${flare(3, 3, "p")}
<circle cx="${X0 - 22}" cy="${cy(1)}" r="11" fill="#ff3f98" stroke="#fff" stroke-width="2"/><circle cx="${X0 - 25}" cy="${cy(1) - 3}" r="3" fill="#fff"/>
<circle cx="${X0 + 4 * S + 22}" cy="${cy(2)}" r="11" fill="#22c8f0" stroke="#fff" stroke-width="2"/><circle cx="${X0 + 4 * S + 19}" cy="${cy(2) - 3}" r="3" fill="#fff"/>
<circle cx="${cx(3)}" cy="${Y0 - 24}" r="34" fill="url(#mirrors-p)"/><circle cx="${cx(3)}" cy="${Y0 - 24}" r="12" fill="none" stroke="#ff8fc4" stroke-width="4.5"/><circle cx="${cx(3)}" cy="${Y0 - 24}" r="12" fill="none" stroke="#fff" stroke-width="1.4"/>
<circle cx="${X0 - 24}" cy="${cy(0)}" r="30" fill="url(#mirrors-c)"/><circle cx="${X0 - 24}" cy="${cy(0)}" r="12" fill="none" stroke="#8fecff" stroke-width="4.500"/><circle cx="${X0 - 24}" cy="${cy(0)}" r="12" fill="none" stroke="#fff" stroke-width="1.400"/>
<g stroke="#fff" stroke-linecap="round" stroke-width="2">${repeat(8, (i) => { const a = (i * 45 + 20) * Math.PI / 180, x = cx(3), y = Y0 - 24; return `<path d="M${(x + Math.cos(a) * 18).toFixed(1)},${(y + Math.sin(a) * 18).toFixed(1)} L${(x + Math.cos(a) * (25 + (i % 2) * 7)).toFixed(1)},${(y + Math.sin(a) * (25 + (i % 2) * 7)).toFixed(1)}" opacity=".85"/>`; })}</g>
${repeat(12, () => `<circle cx="${(40 + rnd() * 220).toFixed(0)}" cy="${(30 + rnd() * 240).toFixed(0)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#ffe6f4" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
