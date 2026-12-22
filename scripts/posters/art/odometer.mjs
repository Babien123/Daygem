/** Odometer: a chrome mileage counter reading 0034, the red last drum rolling over to 35, a multiple of 7. */
export default ({ rnd, repeat }) => {
  const F = `font-family="Arial, Helvetica, sans-serif" font-weight="900" text-anchor="middle"`;
  const DG = ["M5,0 C-1,0 -1,16 5,16 C11,16 11,0 5,0Z", "M2,4 L6,0 V16", "M1,4 C1,-1 9,-1 9,4 C9,8 1,12 1,16 H9", "M1,2 C4,-1 9,0 9,4 C9,7 6,8 4,8 C7,8 10,9 10,12 C10,17 3,17 1,14", "M7,16 V0 L0,11 H10", "M9,0 H2 L1,7 C4,5 10,6 10,11 C10,17 3,17 1,14", "M8,0 C3,2 1,7 1,11 C1,17 9,17 9,11 C9,6 2,6 1,11"];
  const W = 50, H = 96, X0 = 41, Y0 = 130;
  const d = (n, cx, cy, col) => `<path d="${DG[n]}" transform="translate(${cx - 14} ${cy - 22.4}) scale(2.8)" stroke="${col}"/>`;
  const drum = (i, n, off) => { const cx = X0 + i * (W + 6) + W / 2, cy = Y0 + H / 2 + off, last = i === 3, col = last ? "#fff" : "#f4efe2"; return `<g clip-path="url(#odometer-w${i})"><rect x="${cx - W / 2}" y="${Y0}" width="${W}" height="${H}" fill="${last ? "#d92b2b" : "#17181d"}"/><g fill="none" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${d(n, cx, cy, col)}${d(n + 1, cx, cy + 72, col)}${n ? d(n - 1, cx, cy - 72, col) : ""}</g>${last ? repeat(5, (k) => `<path d="M${cx - 20 + k * 10},${Y0 + 6} v${H - 12}" stroke="#fff" stroke-width="1.2" opacity=".16"/>`) : ""}<rect x="${cx - W / 2}" y="${Y0}" width="${W}" height="${H}" fill="url(#odometer-cyl)"/><path d="M${cx - W / 2 + 2},${Y0} v${H}" stroke="#fff" stroke-width="1" opacity=".25"/></g>`; };
  return `<defs>
<radialGradient id="odometer-sky" cx="50%" cy="44%" r="86%"><stop offset="0" stop-color="#c7701a"/><stop offset=".4" stop-color="#5e2a0c"/><stop offset="1" stop-color="#0d0503"/></radialGradient>
<radialGradient id="odometer-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".85"/><stop offset=".5" stop-color="#ffb347" stop-opacity=".25"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
<linearGradient id="odometer-chrome" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#b9c2d0"/><stop offset=".52" stop-color="#4a5262"/><stop offset=".56" stop-color="#8b95a8"/><stop offset="1" stop-color="#1b1f28"/></linearGradient>
<linearGradient id="odometer-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3f4c"/><stop offset="1" stop-color="#0c0d12"/></linearGradient>
<linearGradient id="odometer-cyl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".9"/><stop offset=".3" stop-color="#000" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity=".14"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".9"/></linearGradient>
<linearGradient id="odometer-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6c9"/><stop offset="1" stop-color="#ffab2e"/></linearGradient>
${repeat(4, (i) => `<clipPath id="odometer-w${i}"><rect x="${X0 + i * (W + 6)}" y="${Y0}" width="${W}" height="${H}" rx="7"/></clipPath>`)}
<filter id="odometer-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="odometer-bg">
<rect width="300" height="400" fill="url(#odometer-sky)"/>
<g stroke="#ffd9a0" stroke-linecap="round" opacity=".2">${repeat(24, (i) => `<path d="M${(-40 + rnd() * 300).toFixed(0)},${8 + i * 17} h${(30 + rnd() * 140).toFixed(0)}" stroke-width="${(rnd() * 1.8 + 0.5).toFixed(1)}"/>`)}</g>
<g fill="none" stroke="#ffe0b0" opacity=".1">${repeat(5, (i) => `<ellipse cx="150" cy="178" rx="${130 + i * 36}" ry="${80 + i * 30}"/>`)}</g>
${repeat(26, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#fff0d6" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="odometer-mid">
<ellipse cx="150" cy="178" rx="170" ry="130" fill="url(#odometer-halo)"/>
<ellipse cx="150" cy="316" rx="124" ry="14" fill="#050201" opacity=".6"/>
<rect x="26" y="124" width="260" height="132" rx="26" fill="#000" opacity=".6" filter="url(#odometer-blur)"/>
<rect x="20" y="108" width="260" height="140" rx="26" fill="url(#odometer-chrome)"/>
<rect x="21.2" y="109.2" width="257.6" height="137.6" rx="25" fill="none" stroke="#fff" stroke-width="1.6" opacity=".8"/>
<rect x="31" y="119" width="238" height="118" rx="17" fill="url(#odometer-body)" stroke="#05060a" stroke-width="2"/>
<g fill="#cfd6e2">${[[27, 115], [273, 115], [27, 241], [273, 241]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2"/><circle cx="${x - 0.8}" cy="${y - 0.8}" r="1.2" fill="#fff"/>`).join("")}</g>
</g>
<g id="odometer-hero">
${drum(0, 0, 0)}${drum(1, 0, 0)}${drum(2, 3, 0)}${drum(3, 4, -36)}
<g fill="none" stroke="#0a0b0f" stroke-width="3">${repeat(4, (i) => `<rect x="${X0 + i * (W + 6)}" y="${Y0}" width="${W}" height="${H}" rx="7"/>`)}</g>
<rect x="${X0 + 3 * (W + 6) - 3}" y="${Y0 - 3}" width="${W + 6}" height="${H + 6}" rx="9" fill="none" stroke="#ffd98a" stroke-width="2.4"/>
<rect x="${X0 + 3 * (W + 6) - 7}" y="${Y0 - 7}" width="${W + 14}" height="${H + 14}" rx="12" fill="none" stroke="#ffc24a" stroke-width="5" opacity=".3"/>
<path d="M33,178 l7,-5 v10Z M267,178 l-7,-5 v10Z" fill="#ffd98a"/>
<path d="M40,112 H200" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".9"/>
<g stroke="#fff3c2" stroke-linecap="round" stroke-width="2.6">${repeat(5, (i) => `<path d="M${284 + (i % 2) * 4},${140 + i * 19} h${8 + (i % 2) * 5}" opacity="${i % 2 ? 0.9 : 0.6}"/>`)}</g>
<g transform="translate(150 62) rotate(-4)">
<rect x="-46" y="-21" width="92" height="50" rx="25" fill="#1c0b03"/>
<rect x="-46" y="-26" width="92" height="50" rx="25" fill="#3a1806" stroke="url(#odometer-gold)" stroke-width="3.2"/>
<text y="13" font-size="36" fill="url(#odometer-gold)" ${F}>× 7</text>
<path d="M-36,-10 Q-32,-20 -18,-21" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>
</g>
${repeat(12, () => `<circle cx="${(30 + rnd() * 240).toFixed(0)}" cy="${(40 + rnd() * 250).toFixed(0)}" r="${(rnd() * 1.8 + 0.6).toFixed(1)}" fill="#fff3c2" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
