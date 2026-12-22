/** Snap: a bullseye that just popped up, struck dead centre; a second target already fading behind it. */
export default ({ rnd, repeat }) => {
  const cx = 150, cy = 178;
  const pt = (deg, r, k = 1) => `${(cx + Math.cos((deg * Math.PI) / 180) * r).toFixed(1)},${(cy + Math.sin((deg * Math.PI) / 180) * r * k).toFixed(1)}`;
  return `<defs>
<radialGradient id="snap-sky" cx="50%" cy="42%" r="85%"><stop offset="0" stop-color="#15638a"/><stop offset=".5" stop-color="#0a2c52"/><stop offset="1" stop-color="#040c1f"/></radialGradient>
<radialGradient id="snap-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffb070" stop-opacity=".8"/><stop offset=".55" stop-color="#ff5a3c" stop-opacity=".22"/><stop offset="1" stop-color="#ff5a3c" stop-opacity="0"/></radialGradient>
<linearGradient id="snap-red" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9a70"/><stop offset=".45" stop-color="#f2463a"/><stop offset="1" stop-color="#a5152c"/></linearGradient>
<linearGradient id="snap-white" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ffd3bd"/></linearGradient>
<radialGradient id="snap-hit" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#fff6c8"/><stop offset="1" stop-color="#ffd86b" stop-opacity="0"/></radialGradient>
<filter id="snap-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<g id="snap-bg">
<rect width="300" height="400" fill="url(#snap-sky)"/>
<g fill="none" stroke="#9fe0ff" stroke-width="1">${repeat(6, (i) => `<circle cx="${cx}" cy="${cy}" r="${118 + i * 34}" opacity="${(0.16 - i * 0.024).toFixed(3)}"/>`)}</g>
<g stroke="#9fe0ff" stroke-width="1" opacity=".1">${repeat(12, (i) => `<path d="M${pt(i * 30 + 15, 122)} L${pt(i * 30 + 15, 330)}"/>`)}</g>
${repeat(28, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#d9f4ff" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="snap-mid">
<ellipse cx="150" cy="326" rx="104" ry="14" fill="#01050f" opacity=".65"/>
<circle cx="${cx}" cy="${cy}" r="146" fill="url(#snap-halo)"/>
<g opacity=".4"><circle cx="252" cy="70" r="27" fill="url(#snap-red)"/><circle cx="252" cy="70" r="17" fill="#ffe9de"/><circle cx="252" cy="70" r="8" fill="url(#snap-red)"/>
<circle cx="252" cy="70" r="33" fill="none" stroke="#ffd3bd" stroke-width="1.5" stroke-dasharray="4 6"/></g>
<g opacity=".28"><circle cx="40" cy="262" r="18" fill="url(#snap-red)"/><circle cx="40" cy="262" r="11" fill="#ffe9de"/><circle cx="40" cy="262" r="5" fill="url(#snap-red)"/></g>
<circle cx="${cx + 8}" cy="${cy + 12}" r="102" fill="#020814" opacity=".6" filter="url(#snap-blur)"/>
</g>
<g id="snap-hero">
<circle cx="${cx + 5}" cy="${cy + 8}" r="100" fill="#5d0a1c"/>
<circle cx="${cx}" cy="${cy}" r="100" fill="url(#snap-red)"/>
<circle cx="${cx}" cy="${cy}" r="76" fill="#8f1226" opacity=".5"/>
<circle cx="${cx}" cy="${cy - 2}" r="74" fill="url(#snap-white)"/>
<circle cx="${cx}" cy="${cy}" r="50" fill="#d9a48f" opacity=".6"/>
<circle cx="${cx}" cy="${cy - 2}" r="48" fill="url(#snap-red)"/>
<circle cx="${cx}" cy="${cy - 2}" r="23" fill="url(#snap-white)"/>
<path d="M${pt(196, 99)} A99,99 0 0 1 ${pt(286, 99)}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>
<path d="M${pt(200, 46)} A46,46 0 0 1 ${pt(275, 46)}" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".6"/>
<path d="M${pt(225, 100)} A100,100 0 0 1 ${pt(45, 100)} L${pt(45, 0)}Z" fill="#fff" opacity=".07"/>
<g fill="none" stroke="#fff">${repeat(3, (i) => `<circle cx="${cx}" cy="${cy - 2}" r="${112 + i * 14}" stroke-width="${(3.2 - i).toFixed(1)}" opacity="${(0.75 - i * 0.24).toFixed(2)}"/>`)}</g>
<g stroke="#3a0612" stroke-width="1.6" stroke-linecap="round" fill="none" opacity=".7"><path d="M${cx},${cy - 2} l-16,-22 l-4,-18 M${cx},${cy - 2} l24,-10 l14,4 M${cx},${cy - 2} l-6,26 l8,14 M${cx},${cy - 2} l-24,8"/></g>
<circle cx="${cx}" cy="${cy - 2}" r="40" fill="url(#snap-hit)"/>
<path d="M${repeat(16, (i) => `${i ? "L" : ""}${pt(i * 22.5 - 8, i % 2 ? 9 : 30 + (i % 4) * 5)} `).trim()}Z" transform="translate(0 -2)" fill="#fff"/>
<g stroke="#fff6d0" stroke-linecap="round" stroke-width="2.8">${repeat(12, (i) => `<path d="M${pt(i * 30 + 10, 106)} L${pt(i * 30 + 10, 118 + (i % 3) * 9)}" opacity="${i % 2 ? 0.95 : 0.6}"/>`)}</g>
${repeat(12, (i) => `<circle cx="${pt(i * 30 + 24 + rnd() * 10, 92 + rnd() * 50).replace(",", '" cy="')}" r="${(rnd() * 2.2 + 0.8).toFixed(1)}" fill="#fff0c4" opacity="${(rnd() * 0.5 + 0.4).toFixed(2)}"/>`)}
</g>`;
};
