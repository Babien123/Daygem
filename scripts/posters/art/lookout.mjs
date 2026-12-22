/** Lookout: a crowd of lookalike icons, the card that says who to find, and a golden lens that has just caught the match. */
export default ({ rnd, repeat }) => {
  const f = (v) => v.toFixed(1);
  const hex = (r) => "M" + [0, 1, 2, 3, 4, 5].map((i) => `${f(Math.cos((i * 60 - 90) * Math.PI / 180) * r)},${f(Math.sin((i * 60 - 90) * Math.PI / 180) * r)}`).join(" L") + " Z";
  const body = (shape, r) => [`<circle r="${r}"/>`, `<rect x="${-r * 0.88}" y="${-r * 0.88}" width="${r * 1.76}" height="${r * 1.76}" rx="${f(r * 0.3)}"/>`, `<path d="M0,${-r} L${f(r * 0.95)},${f(r * 0.72)} L${f(-r * 0.95)},${f(r * 0.72)} Z" stroke-width="${f(r * 0.25)}" stroke-linejoin="round"/>`, `<path d="${hex(r)}" stroke-width="${f(r * 0.2)}" stroke-linejoin="round"/>`][shape];
  const mark = (m, r, ink) => [``, `<circle r="${f(r * 0.3)}" fill="${ink}"/>`, `<rect x="${f(-r * 0.62)}" y="${f(-r * 0.14)}" width="${f(r * 1.24)}" height="${f(r * 0.28)}" rx="${f(r * 0.14)}" fill="${ink}"/>`, `<circle r="${f(r * 0.42)}" fill="none" stroke="${ink}" stroke-width="${f(r * 0.17)}"/>`][m];
  const icon = (x, y, r, shape, col, m, rot = 0, lite = false) => `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${rot.toFixed(0)})">${lite ? "" : `<g transform="translate(${f(r * 0.14)} ${f(r * 0.26)})" fill="#070420" stroke="#070420" opacity=".55">${body(shape, r)}</g>`}<g fill="url(#lookout-${col})" stroke="url(#lookout-${col})">${body(shape, r)}</g>${mark(m, r, col === "t" ? "#0b3c3a" : "#1c1147")}<path d="M${f(-r * 0.5)},${f(-r * 0.5)} q${f(r * 0.2)},${f(-r * 0.3)} ${f(r * 0.55)},${f(-r * 0.32)}" fill="none" stroke="#fff" stroke-width="${f(r * 0.11)}" stroke-linecap="round" opacity=".75"/></g>`;
  const L = [158, 186, 62];
  const crowd = [];
  const cols = ["t", "p", "b", "o"];
  for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++) {
    const x = 32 + c * 59 + (r % 2) * 14 + (rnd() - 0.5) * 12, y = 36 + r * 52 + (rnd() - 0.5) * 12;
    if (Math.hypot(x - L[0], y - L[1]) < 76 || (x < 110 && y < 105) || (x > 205 && y > 225 && y < 300)) { rnd(); continue; }
    const k = crowd.length;
    const shp = k % 3 === 0 ? 3 : (k * 7) % 4, col = k % 4 === 1 ? "t" : cols[(k * 3 + 1) % 4];
    let m = k % 3 === 0 ? 2 + (k % 2) : k % 4;
    if (shp === 3 && col === "t" && m === 1) m = 3;
    crowd.push(icon(x, y, 16, shp, col, m, (rnd() - 0.5) * 40, true));
  }
  return `<defs>
<radialGradient id="lookout-sky" cx="52%" cy="44%" r="90%"><stop offset="0" stop-color="#4a3fd6"/><stop offset=".45" stop-color="#241a8a"/><stop offset="1" stop-color="#090629"/></radialGradient>
<linearGradient id="lookout-t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b8fff0"/><stop offset="1" stop-color="#19c2a4"/></linearGradient>
<linearGradient id="lookout-p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb8d9"/><stop offset="1" stop-color="#ef3f8e"/></linearGradient>
<linearGradient id="lookout-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a9d4ff"/><stop offset="1" stop-color="#3a78f0"/></linearGradient>
<linearGradient id="lookout-o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe2a0"/><stop offset="1" stop-color="#f08a24"/></linearGradient>
<linearGradient id="lookout-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6c8"/><stop offset=".4" stop-color="#ffcf52"/><stop offset="1" stop-color="#a8611a"/></linearGradient>
<radialGradient id="lookout-glass" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="#9c93ff" stop-opacity=".75"/><stop offset=".7" stop-color="#4336c9" stop-opacity=".8"/><stop offset="1" stop-color="#1c1470" stop-opacity=".9"/></radialGradient>
<radialGradient id="lookout-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe08a" stop-opacity=".7"/><stop offset=".55" stop-color="#ffcf52" stop-opacity=".22"/><stop offset="1" stop-color="#ffcf52" stop-opacity="0"/></radialGradient>
<linearGradient id="lookout-card" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cfc8ff"/></linearGradient>
<filter id="lookout-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="lookout-bg">
<rect width="300" height="400" fill="url(#lookout-sky)"/>
<g fill="none" stroke="#bdb6ff" opacity=".14">${repeat(7, (i) => `<circle cx="${L[0]}" cy="${L[1]}" r="${92 + i * 36}" stroke-width="${i % 2 ? 0.6 : 1.1}"/>`)}</g>
${repeat(26, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#e6e2ff" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="lookout-mid">
<g opacity=".62">${crowd.join("")}</g>
<circle cx="${L[0]}" cy="${L[1]}" r="120" fill="url(#lookout-halo)"/>
<path d="M92,92 L${L[0] - 40},${L[1] - 46}" stroke="#ffe08a" stroke-width="2" stroke-dasharray="1 7" stroke-linecap="round" opacity=".9"/>
<g transform="translate(64 66) rotate(-9)"><rect x="-33" y="-36" width="70" height="78" rx="12" fill="#070420" opacity=".6" filter="url(#lookout-blur)"/><rect x="-36" y="-40" width="72" height="80" rx="12" fill="url(#lookout-card)"/><rect x="-36" y="-40" width="72" height="80" rx="12" fill="none" stroke="#ffcf52" stroke-width="2.5"/>${icon(0, 0, 21, 3, "t", 1)}</g>
</g>
<g id="lookout-hero">
<circle cx="${L[0] + 7}" cy="${L[1] + 14}" r="${L[2] + 8}" fill="#070420" opacity=".6" filter="url(#lookout-blur)"/>
<path d="M${L[0] + 50},${L[1] + 50} L${L[0] + 92},${L[1] + 92}" stroke="#3a1c08" stroke-width="22" stroke-linecap="round"/>
<path d="M${L[0] + 50},${L[1] + 50} L${L[0] + 92},${L[1] + 92}" stroke="url(#lookout-gold)" stroke-width="17" stroke-linecap="round"/>
<path d="M${L[0] + 53},${L[1] + 45} L${L[0] + 93},${L[1] + 85}" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"/>
<circle cx="${L[0]}" cy="${L[1]}" r="${L[2]}" fill="url(#lookout-glass)"/>
${icon(L[0], L[1] + 2, 36, 3, "t", 1, 8)}
<circle cx="${L[0]}" cy="${L[1]}" r="${L[2]}" fill="none" stroke="#3a1c08" stroke-width="13"/>
<circle cx="${L[0]}" cy="${L[1]}" r="${L[2]}" fill="none" stroke="url(#lookout-gold)" stroke-width="10"/>
<path d="M${L[0] - 48},${L[1] - 49} A68,68 0 0 1 ${L[0] + 30},${L[1] - 61.5}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".85"/>
<path d="M${L[0] - 44},${L[1] - 14} A46,46 0 0 1 ${L[0] - 14},${L[1] - 44}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/>
<g stroke="#fff3c2" stroke-linecap="round" stroke-width="2.4">${repeat(7, (i) => { const a = -2.9 + i * 0.36; return `<path d="M${f(L[0] + Math.cos(a) * 76)},${f(L[1] + Math.sin(a) * 76)} L${f(L[0] + Math.cos(a) * (85 + (i % 2) * 8))},${f(L[1] + Math.sin(a) * (85 + (i % 2) * 8))}" opacity="${i % 2 ? 0.9 : 0.55}"/>`; })}</g>
</g>`;
};
