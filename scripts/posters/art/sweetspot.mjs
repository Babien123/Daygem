/** Sweet Spot: a needle sweeping a dial, stopped dead in the glowing green zone. */
export default ({ rnd, repeat }) => {
  const cx = 150, cy = 192, r = 104;
  const pt = (deg, rad) => `${(cx + Math.cos((deg * Math.PI) / 180) * rad).toFixed(1)},${(cy + Math.sin((deg * Math.PI) / 180) * rad).toFixed(1)}`;
  const arc = (a0, a1, rad) => `M${pt(a0, rad)} A${rad},${rad} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${pt(a1, rad)}`;
  const needle = -62;
  return `<defs>
<radialGradient id="sweetspot-sky" cx="56%" cy="38%" r="85%"><stop offset="0" stop-color="#b3263f"/><stop offset=".45" stop-color="#4a0d22"/><stop offset="1" stop-color="#12030c"/></radialGradient>
<radialGradient id="sweetspot-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#58ffb0" stop-opacity=".75"/><stop offset=".5" stop-color="#2fd98a" stop-opacity=".22"/><stop offset="1" stop-color="#2fd98a" stop-opacity="0"/></radialGradient>
<radialGradient id="sweetspot-face" cx="38%" cy="26%" r="90%"><stop offset="0" stop-color="#3a1c33"/><stop offset=".6" stop-color="#1b0a1c"/><stop offset="1" stop-color="#0c040e"/></radialGradient>
<linearGradient id="sweetspot-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9d6"/><stop offset=".35" stop-color="#ff8d7a"/><stop offset="1" stop-color="#5a1226"/></linearGradient>
<linearGradient id="sweetspot-zone" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1fbf78"/><stop offset=".5" stop-color="#b9ffd9"/><stop offset="1" stop-color="#27d588"/></linearGradient>
<linearGradient id="sweetspot-needle" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ffd9a0"/></linearGradient>
<radialGradient id="sweetspot-hub" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#fff7e6"/><stop offset=".5" stop-color="#ffb35c"/><stop offset="1" stop-color="#9c3d1c"/></radialGradient>
<filter id="sweetspot-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="sweetspot-bg">
<rect width="300" height="400" fill="url(#sweetspot-sky)"/>
<g stroke="#ffb9ae" stroke-linecap="round" opacity=".16">${repeat(18, (i) => `<path d="M${(-30 + rnd() * 230).toFixed(0)},${18 + i * 21} h${(30 + rnd() * 120).toFixed(0)}" stroke-width="${(rnd() * 1.8 + 0.6).toFixed(1)}"/>`)}</g>
${repeat(26, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#ffe3da" opacity="${(rnd() * 0.45 + 0.08).toFixed(2)}"/>`)}
</g>
<g id="sweetspot-mid">
<ellipse cx="150" cy="330" rx="118" ry="16" fill="#050104" opacity=".6"/>
<circle cx="${pt(needle, 96).split(",")[0]}" cy="${pt(needle, 96).split(",")[1]}" r="92" fill="url(#sweetspot-halo)"/>
<circle cx="${cx}" cy="${cy + 6}" r="${r + 20}" fill="#0a0208" opacity=".55" filter="url(#sweetspot-blur)"/>
<circle cx="${cx}" cy="${cy}" r="${r + 16}" fill="url(#sweetspot-rim)"/>
<circle cx="${cx}" cy="${cy}" r="${r + 9}" fill="url(#sweetspot-face)"/>
<path d="M${pt(200, r + 12)} A${r + 12},${r + 12} 0 0 1 ${pt(292, r + 12)}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".5"/>
</g>
<g id="sweetspot-hero">
<path d="${arc(150, 390, r - 10)}" fill="none" stroke="#2a1026" stroke-width="20" stroke-linecap="round"/>
<path d="${arc(150, 250, r - 10)}" fill="none" stroke="#ff5a5f" stroke-width="20" stroke-linecap="round" opacity=".9"/>
<path d="${arc(250, 278, r - 10)}" fill="none" stroke="#ffb84d" stroke-width="20" opacity=".95"/>
<path d="${arc(318, 390, r - 10)}" fill="none" stroke="#ff5a5f" stroke-width="20" stroke-linecap="round" opacity=".55"/>
<path d="${arc(280, 316, r - 10)}" fill="none" stroke="#58ffb0" stroke-width="34" opacity=".5" filter="url(#sweetspot-blur)"/>
<path d="${arc(280, 316, r - 10)}" fill="none" stroke="url(#sweetspot-zone)" stroke-width="24"/>
<path d="${arc(281, 315, r + 1)}" fill="none" stroke="#fff" stroke-width="1.6" opacity=".8"/>
<g stroke="#ffe3da" stroke-linecap="round">${repeat(25, (i) => { const a = 150 + i * 10; return `<path d="M${pt(a, r - 30)} L${pt(a, r - (i % 3 ? 35 : 41))}" stroke-width="${i % 3 ? 1.2 : 2.2}" opacity="${i % 3 ? 0.35 : 0.7}"/>`; })}</g>
${repeat(5, (i) => `<path d="M${cx},${cy} L${pt(needle - 9 - i * 9, r - 16)}" stroke="#ffe9c9" stroke-width="5" stroke-linecap="round" opacity="${(0.2 - i * 0.036).toFixed(3)}"/>`)}
<path d="M${pt(needle + 90, 7)} L${pt(needle, r - 12)} L${pt(needle - 90, 7)} Z" fill="#12040c" opacity=".5" transform="translate(4 7)"/>
<path d="M${pt(needle + 90, 7)} L${pt(needle, r - 12)} L${pt(needle - 90, 7)} Z" fill="url(#sweetspot-needle)"/>
<circle cx="${cx}" cy="${cy}" r="15" fill="url(#sweetspot-hub)" stroke="#3a0f16" stroke-width="2"/>
<circle cx="${cx - 4}" cy="${cy - 5}" r="4" fill="#fff" opacity=".8"/>
<g stroke="#eafff3" stroke-linecap="round" stroke-width="2.4">${repeat(7, (i) => { const a = needle - 36 + i * 12; return `<path d="M${pt(a, r + 24)} L${pt(a, r + 32 + (i % 2) * 8)}" opacity="${i % 2 ? 0.9 : 0.55}"/>`; })}</g>
</g>`;
};
