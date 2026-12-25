/** Stick: a spinning faceted gem wheel bristling with crystal pins, one more pin streaking up into the last safe gap. */
export default ({ rnd, repeat }) => {
  const cx = 150, cy = 158, R = 56;
  const o = (k, r) => { const an = ((k * 45 + 10) * Math.PI) / 180; return `${(Math.cos(an) * r).toFixed(1)},${(Math.sin(an) * r).toFixed(1)}`; };
  const pin = `<path d="M0,-3.4 L46,-4.6 L46,4.6 L0,3.4Z" fill="url(#stick-pin)"/><path d="M0,-3.4 L46,-4.6" stroke="#fff" stroke-width="1.2"/><circle cx="52" cy="0" r="9" fill="url(#stick-knob)" stroke="#fff3c2" stroke-width="1"/><circle cx="49" cy="-3" r="2.4" fill="#fff"/>`;
  const angs = [-150, -112, -74, -30, 8, 44, 128, 172];
  const arc = (a0, a1, r) => { const q = (d) => `${(cx + Math.cos((d * Math.PI) / 180) * r).toFixed(1)},${(cy + Math.sin((d * Math.PI) / 180) * r).toFixed(1)}`; return `M${q(a0)} A${r},${r} 0 0 1 ${q(a1)}`; };
  return `<defs>
<radialGradient id="stick-sky" cx="50%" cy="40%" r="85%"><stop offset="0" stop-color="#128a96"/><stop offset=".5" stop-color="#0a3f5c"/><stop offset="1" stop-color="#03101f"/></radialGradient>
<radialGradient id="stick-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffb0e0" stop-opacity=".85"/><stop offset=".5" stop-color="#ff5fb0" stop-opacity=".22"/><stop offset="1" stop-color="#ff5fb0" stop-opacity="0"/></radialGradient>
<linearGradient id="stick-table" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0fa"/><stop offset=".45" stop-color="#ff7ac2"/><stop offset="1" stop-color="#b01f78"/></linearGradient>
<linearGradient id="stick-pin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#d9f4ff"/><stop offset="1" stop-color="#6fa8d8"/></linearGradient>
<radialGradient id="stick-knob" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#fff8d6"/><stop offset=".5" stop-color="#ffc83c"/><stop offset="1" stop-color="#b86a00"/></radialGradient>
<linearGradient id="stick-tr" x1="0" y1="250" x2="0" y2="400" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff3c2"/><stop offset="1" stop-color="#ffc83c" stop-opacity="0"/></linearGradient>
<filter id="stick-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="stick-bg">
<rect width="300" height="400" fill="url(#stick-sky)"/>
<g fill="none" stroke="#9ff2ff" opacity=".1">${repeat(6, (i) => `<circle cx="${cx}" cy="${cy}" r="${128 + i * 28}"/>`)}</g>
<g stroke="#c9f8ff" stroke-linecap="round">${repeat(18, () => `<path d="M${(rnd() * 300).toFixed(0)},${(200 + rnd() * 200).toFixed(0)} v${(rnd() * 44 + 10).toFixed(0)}" stroke-width="${(rnd() * 1.5 + 0.5).toFixed(1)}" opacity="${(rnd() * 0.2 + 0.05).toFixed(2)}"/>`)}</g>
${repeat(34, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#e2fbff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="stick-mid">
<circle cx="${cx}" cy="${cy}" r="150" fill="url(#stick-halo)"/>
<g fill="none" stroke="#ffd0ec" stroke-linecap="round">${repeat(4, (i) => `<path d="${arc(i * 90 + 20, i * 90 + 62, 126)}" stroke-width="${i % 2 ? 2.4 : 1.4}" opacity="${i % 2 ? 0.55 : 0.35}"/><path d="${arc(i * 90 + 50, i * 90 + 80, 136)}" stroke-width="1.2" opacity=".3"/>`)}</g>
<path d="M150,400 V268" stroke="url(#stick-tr)" stroke-width="30" opacity=".3" stroke-linecap="round"/>
</g>
<g id="stick-hero">
${angs.map((d) => `<g transform="translate(${cx} ${cy}) rotate(${d}) translate(${R - 8} 0)">${pin}</g>`).join("")}
<circle cx="${cx + 3}" cy="${cy + 7}" r="${R + 2}" fill="#02101c" opacity=".5"/>
<g transform="translate(${cx} ${cy})">
${repeat(8, (k) => { const m = ((k * 45 + 32.5) * Math.PI) / 180, l = 52 - 30 * (Math.cos(m) * 0.6 + Math.sin(m) * 0.8); return `<path d="M${o(k, R)} L${o(k + 1, R)} L${o(k + 1, 30)} L${o(k, 30)}Z" fill="hsl(${322 + k * 3},82%,${l.toFixed(0)}%)"/>`; })}
<path d="M${repeat(8, (k) => `${k ? "L" : ""}${o(k, 30)} `)}Z" fill="url(#stick-table)"/>
<path d="M${repeat(8, (k) => `${k ? "L" : ""}${o(k, R)} `)}Z" fill="none" stroke="#fff0fa" stroke-width="1.8" opacity=".9"/>
<path d="M${repeat(8, (k) => `${k ? "L" : ""}${o(k, 30)} `)}Z" fill="none" stroke="#fff" stroke-width="1" opacity=".6"/>
<path d="M-18,-14 L-4,-20 L-12,-2Z" fill="#fff" opacity=".75"/><circle r="5" fill="#fff" opacity=".9"/>
</g>
<path d="${arc(196, 250, R + 5)}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>
<g fill="none" stroke-linecap="round"><path d="M150,400 V300" stroke="url(#stick-tr)" stroke-width="12" opacity=".7"/><path d="M150,400 V300" stroke="#fff" stroke-width="2.4" opacity=".8"/><path d="M134,330 V290 M166,340 V296" stroke="#fff3c2" stroke-width="1.6" opacity=".6"/></g>
<g transform="translate(150 236) rotate(90)">${pin}</g>
<g stroke="#fff" stroke-linecap="round" stroke-width="2">${repeat(5, (i) => { const an = Math.PI * (1.2 + i * 0.15); return `<path d="M${(150 + Math.cos(an) * 8).toFixed(1)},${(232 + Math.sin(an) * 8).toFixed(1)} L${(150 + Math.cos(an) * (15 + (i % 2) * 6)).toFixed(1)},${(232 + Math.sin(an) * (15 + (i % 2) * 6)).toFixed(1)}" opacity=".85"/>`; })}</g>
</g>`;
};
