/** Four Up: a pale disc dropping into the upright frame to finish a diagonal four. */
export default ({ rnd, repeat }) => {
  const C = 44, x0 = 40, y0 = 98;
  const grid = ["     ", "   t ", "  ya ", " yaay", "yaaya"];
  const cells = [];
  grid.forEach((row, r) => [...row].forEach((ch, c) => cells.push({ ch, x: x0 + C / 2 + c * C, y: y0 + C / 2 + r * C })));
  const disc = (x, y, k, r = 17.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#fourup-${k})"/><circle cx="${x}" cy="${y}" r="${(r * 0.66).toFixed(1)}" fill="none" stroke="url(#fourup-${k}r)" stroke-width="2"/><circle cx="${x - 6}" cy="${y - 8}" r="3.4" fill="#fff" opacity="${k === "y" ? 0.9 : 0.35}"/>`;
  return `<defs>
<radialGradient id="fourup-sky" cx="50%" cy="36%" r="88%"><stop offset="0" stop-color="#f08a3c"/><stop offset=".4" stop-color="#9a3418"/><stop offset="1" stop-color="#1a0508"/></radialGradient>
<linearGradient id="fourup-frame" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5b7dff"/><stop offset=".45" stop-color="#2c3fc4"/><stop offset="1" stop-color="#141a66"/></linearGradient>
<radialGradient id="fourup-y" cx="34%" cy="28%" r="78%"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#f2e6c4"/><stop offset="1" stop-color="#a8946a"/></radialGradient>
<radialGradient id="fourup-a" cx="34%" cy="28%" r="78%"><stop offset="0" stop-color="#7d8cb4"/><stop offset=".55" stop-color="#323b58"/><stop offset="1" stop-color="#0f1322"/></radialGradient>
<radialGradient id="fourup-hole" cx="50%" cy="60%" r="60%"><stop offset="0" stop-color="#3a0f0c"/><stop offset="1" stop-color="#0a0410"/></radialGradient>
<radialGradient id="fourup-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff3c9" stop-opacity=".9"/><stop offset=".45" stop-color="#ffc56a" stop-opacity=".3"/><stop offset="1" stop-color="#ffb04a" stop-opacity="0"/></radialGradient>
<linearGradient id="fourup-trail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff6d8" stop-opacity=".8"/></linearGradient>
<linearGradient id="fourup-yr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#9a8660"/></linearGradient>
<linearGradient id="fourup-ar" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b4c0e2" stop-opacity=".6"/><stop offset="1" stop-color="#05060c"/></linearGradient>
<linearGradient id="fourup-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#080b3c"/><stop offset=".55" stop-color="#1a2590"/><stop offset="1" stop-color="#b5c6ff"/></linearGradient>
<filter id="fourup-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="fourup-bg">
<rect width="300" height="400" fill="url(#fourup-sky)"/>
<g stroke="#ffd9a8" stroke-width="1" opacity=".13">${repeat(13, (i) => `<path d="M${i * 27 - 12},0 L${i * 27 - 70},400"/>`)}</g>
<g fill="none" stroke="#ffe0b0" stroke-width="1">${repeat(5, (i) => `<circle cx="190" cy="60" r="${40 + i * 46}" opacity="${(0.2 - i * 0.035).toFixed(2)}"/>`)}</g>
${repeat(26, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#fff0d0" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="fourup-mid" transform="rotate(-5 150 200)">
<circle cx="194" cy="60" r="92" fill="url(#fourup-halo)"/>
<rect x="36" y="100" width="240" height="250" rx="22" fill="#12040a" opacity=".65" filter="url(#fourup-blur)"/>
<rect x="38" y="96" width="236" height="262" rx="20" fill="#0c1048"/>
<rect x="28" y="86" width="244" height="262" rx="20" fill="url(#fourup-frame)"/>
<rect x="29.2" y="87.2" width="241.6" height="259.6" rx="19" fill="none" stroke="#bcd0ff" stroke-width="1.8" opacity=".75"/>
<path d="M28,180 V106 a20,20 0 0 1 20,-20 H252 a20,20 0 0 1 20,20 v18 Q150,96 28,180Z" fill="#fff" opacity=".12"/>
<g stroke="#0d1252" stroke-width="1.2" opacity=".5">${repeat(4, (i) => `<path d="M${x0 + C + i * C},92 v250"/>`)}</g>
</g>
<g id="fourup-hero" transform="rotate(-5 150 200)">
${cells.map(({ ch, x, y }) => `<circle cx="${x}" cy="${y}" r="19" fill="url(#fourup-hole)" stroke="url(#fourup-rim)" stroke-width="2"/>${ch === "y" || ch === "a" ? disc(x, y, ch) : ""}`).join("")}
<path d="M62,296 L194,164" stroke="#fff3c0" stroke-width="16" stroke-linecap="round" opacity=".16"/>
<path d="M62,296 L194,164" stroke="#fff6d0" stroke-width="5" stroke-linecap="round" opacity=".55"/>
<path d="M62,296 L194,164" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".9"/>
<circle cx="194" cy="164" r="17.5" fill="#ffe7a8" opacity=".22"/><circle cx="194" cy="164" r="17.5" fill="none" stroke="#fff3c9" stroke-width="2" stroke-dasharray="5 4"/>
<rect x="175" y="-30" width="38" height="92" fill="url(#fourup-trail)" opacity=".7"/>
<g stroke="#fff" stroke-linecap="round" stroke-width="1.6">${repeat(6, (i) => `<path d="M${177 + i * 6.8},${(rnd() * 20 - 20).toFixed(0)} V${(30 + rnd() * 16).toFixed(0)}" opacity="${(0.3 + rnd() * 0.5).toFixed(1)}"/>`)}</g>
<circle cx="194" cy="60" r="27" fill="#ffd98a" opacity=".3"/>
${disc(194, 60, "y", 21)}
<circle cx="194" cy="60" r="21" fill="none" stroke="#fff" stroke-width="1.4" opacity=".9"/>
<g fill="#fff6d8">${repeat(10, () => `<circle cx="${(150 + rnd() * 90).toFixed(0)}" cy="${(70 + rnd() * 40).toFixed(0)}" r="${(rnd() * 1.5 + 0.6).toFixed(1)}" opacity="${(0.4 + rnd() * 0.5).toFixed(1)}"/>`)}</g>
</g>`;
};
