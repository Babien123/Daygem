/** Twins: two cream cards showing the same blue star, slammed the instant they match, green light bursting between them. */
export default ({ rnd, repeat }) => {
  const star = repeat(10, (i) => { const a = ((i * 36 - 90) * Math.PI) / 180, r = i % 2 ? 13.5 : 32; return `${i ? "L" : "M"}${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)} `; }) + "Z";
  const card = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})">
<rect x="-52" y="-72" width="104" height="144" rx="16" fill="#3dffa0" opacity=".6" filter="url(#twins-blur)"/>
<rect x="-46" y="-62" width="104" height="144" rx="16" fill="#1c0418" opacity=".6"/>
<rect x="-52" y="-66" width="104" height="144" rx="16" fill="#b08a8a"/>
<rect x="-52" y="-72" width="104" height="144" rx="16" fill="url(#twins-card)" stroke="#4fe08a" stroke-width="3.4"/>
<rect x="-45" y="-65" width="90" height="130" rx="11" fill="none" stroke="#d9c4b4" stroke-width="1.2"/>
<path d="M-50,-40 L-50,-58 Q-50,-70 -38,-70 L20,-70 L-30,40 L-50,40Z" fill="#fff" opacity=".55"/>
<path d="${star}" fill="#0a1a5c" opacity=".35" transform="translate(2.5 4)"/>
<path d="${star}" fill="url(#twins-star)" stroke="#1d3fbf" stroke-width="2" stroke-linejoin="round"/>
<path d="M0,-32 L7.9,-10.9 L0,0 L-7.9,-10.9Z M-30.4,-9.9 L-7.9,-10.9 L0,0Z" fill="#fff" opacity=".35"/>
<path d="M-38,-70.3 h54" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g>`;
  return `<defs>
<radialGradient id="twins-sky" cx="50%" cy="42%" r="88%"><stop offset="0" stop-color="#d0366e"/><stop offset=".5" stop-color="#5c1248"/><stop offset="1" stop-color="#16041c"/></radialGradient>
<radialGradient id="twins-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#b8ffd6" stop-opacity=".9"/><stop offset=".4" stop-color="#3fe08a" stop-opacity=".5"/><stop offset="1" stop-color="#4fe08a" stop-opacity="0"/></radialGradient>
<linearGradient id="twins-card" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffdf6"/><stop offset=".6" stop-color="#f6ecdc"/><stop offset="1" stop-color="#dcc4b4"/></linearGradient>
<linearGradient id="twins-star" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9cd0ff"/><stop offset=".45" stop-color="#3f7dff"/><stop offset="1" stop-color="#1a2fb0"/></linearGradient>
<filter id="twins-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<g id="twins-bg">
<rect width="300" height="400" fill="url(#twins-sky)"/>
<g stroke="#ffc2dc" stroke-width="1.4" stroke-linecap="round" opacity=".2">${repeat(28, (i) => { const a = (i * 12.86 + rnd() * 6) * Math.PI / 180, r0 = 150 + rnd() * 40, r1 = r0 + 20 + rnd() * 60; return `<path d="M${(150 + Math.cos(a) * r0).toFixed(0)},${(180 + Math.sin(a) * r0).toFixed(0)} L${(150 + Math.cos(a) * r1).toFixed(0)},${(180 + Math.sin(a) * r1).toFixed(0)}"/>`; })}</g>
<g fill="none" stroke="#ffc2dc" stroke-width="1">${repeat(4, (i) => `<circle cx="150" cy="180" r="${140 + i * 36}" opacity="${(0.14 - i * 0.028).toFixed(3)}"/>`)}</g>
${repeat(26, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#ffe3f0" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="twins-mid">
<ellipse cx="150" cy="320" rx="128" ry="15" fill="#0a020c" opacity=".65"/>
<circle cx="150" cy="180" r="150" fill="url(#twins-halo)"/>
<g fill="none" stroke="#e4fff0">${repeat(3, (i) => `<ellipse cx="150" cy="182" rx="${126 + i * 16}" ry="${112 + i * 16}" stroke-width="${(2.6 - i * 0.8).toFixed(1)}" opacity="${(0.6 - i * 0.18).toFixed(2)}"/>`)}</g>
<path d="M${repeat(20, (i) => { const a = (i * 18 + 9) * Math.PI / 180, r = i % 2 ? 40 : 100 + (i % 4) * 14; return `${i ? "L" : ""}${(150 + Math.cos(a) * r).toFixed(0)},${(180 + Math.sin(a) * r * 0.95).toFixed(0)} `; }).trim()}Z" fill="#5dffa6" opacity=".55"/>
</g>
<g id="twins-hero">
${card(92, 186, -8)}${card(208, 176, 7)}
<g stroke="#e4fff0" stroke-linecap="round" stroke-width="3">${repeat(5, (i) => `<path d="M${150 + (i - 2) * 7},${88 - Math.abs(i - 2) * -6} l${(i - 2) * 4},-${16 + (i % 2) * 8}" opacity="${i % 2 ? 0.95 : 0.6}"/>`)}${repeat(5, (i) => `<path d="M${150 + (i - 2) * 7},${276 - Math.abs(i - 2) * 6} l${(i - 2) * 4},${14 + (i % 2) * 8}" opacity="${i % 2 ? 0.95 : 0.6}"/>`)}</g>
<path d="M150,160 l4,13 l13,4 l-13,4 l-4,13 l-4,-13 l-13,-4 l13,-4Z" fill="#fff"/>
${repeat(12, () => `<circle cx="${(24 + rnd() * 252).toFixed(0)}" cy="${(40 + rnd() * 250).toFixed(0)}" r="${(rnd() * 2 + 0.6).toFixed(1)}" fill="#e4fff0" opacity="${(rnd() * 0.55 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
