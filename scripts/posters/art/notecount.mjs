/** Note Count: six glossy notes bursting out at once around the number you have to catch. */
export default ({ rnd, repeat }) => {
  const cols = [["#7df9ff", "#0f7f9c"], ["#fff2a8", "#e09a1c"], ["#a8ffd2", "#1c9c6a"], ["#ffffff", "#8f7af5"], ["#7df9ff", "#0f7f9c"], ["#fff2a8", "#e09a1c"]];
  const note = (i) => { const a = (-90 + i * 60 + 18) * (Math.PI / 180), d = 104, x = 150 + Math.cos(a) * d, y = 182 + Math.sin(a) * d * 0.96, s = 1 + (i % 2) * 0.14, rot = [-12, 14, 22, -8, -18, 10][i];
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot}) scale(${s})">
<g transform="translate(4 6)" fill="#1c0428" stroke="#1c0428" opacity=".45"><ellipse cx="-6" cy="16" rx="14" ry="10.5" transform="rotate(-22 -6 16)"/><path d="M6,13 V-26" stroke-width="5" stroke-linecap="round"/></g>
<path d="M6,-26 q20,4 17,26 q-5,-13 -17,-13 Z" fill="url(#notecount-n${i % 4})" stroke="#fff" stroke-width="1" stroke-linejoin="round"/>
<path d="M6,13 V-26" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
<ellipse cx="-6" cy="16" rx="14" ry="10.5" fill="url(#notecount-n${i % 4})" stroke="#fff" stroke-width="1.6" transform="rotate(-22 -6 16)"/>
<ellipse cx="-11" cy="11.500" rx="5.500" ry="2.6" fill="#fff" opacity=".9" transform="rotate(-22 -11 11.500)"/></g>`; };
  return `<defs>
<radialGradient id="notecount-sky" cx="50%" cy="46%" r="85%"><stop offset="0" stop-color="#f03cb4"/><stop offset=".4" stop-color="#9a1a9c"/><stop offset=".75" stop-color="#3c0c60"/><stop offset="1" stop-color="#12041f"/></radialGradient>
<radialGradient id="notecount-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".4" stop-color="#ffb0f0" stop-opacity=".3"/><stop offset="1" stop-color="#ffb0f0" stop-opacity="0"/></radialGradient>
${cols.slice(0, 4).map((c, i) => `<linearGradient id="notecount-n${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient>`).join("")}
<linearGradient id="notecount-tile" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5a2a90"/><stop offset=".5" stop-color="#2a0f58"/><stop offset="1" stop-color="#14062c"/></linearGradient>
<linearGradient id="notecount-num" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#8ffbff"/></linearGradient>
<filter id="notecount-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<g id="notecount-bg">
<rect width="300" height="400" fill="url(#notecount-sky)"/>
<g stroke="#ffd0f4" stroke-linecap="round">${repeat(48, (i) => { const a = (i / 48) * Math.PI * 2 + 0.03, r0 = 70 + rnd() * 90, r1 = r0 + 30 + rnd() * 130; return `<path d="M${(150 + Math.cos(a) * r0).toFixed(0)},${(182 + Math.sin(a) * r0).toFixed(0)} L${(150 + Math.cos(a) * r1).toFixed(0)},${(182 + Math.sin(a) * r1).toFixed(0)}" stroke-width="${(rnd() * 2.4 + 0.5).toFixed(1)}" opacity="${(rnd() * 0.22 + 0.06).toFixed(2)}"/>`; })}</g>
<g fill="none" stroke="#fff">${repeat(4, (i) => `<circle cx="150" cy="182" r="${128 + i * 34}" stroke-width="1" opacity="${0.16 - i * 0.035}"/>`)}</g>
${repeat(24, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.4 + 0.4).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="notecount-mid">
<circle cx="150" cy="182" r="150" fill="url(#notecount-halo)"/>
<ellipse cx="152" cy="326" rx="96" ry="12" fill="#12041f" opacity=".5"/>
${repeat(6, (i) => { const a = (-90 + i * 60 + 18) * (Math.PI / 180), c = Math.cos(a), s = Math.sin(a); return `<path d="M${(150 + c * 50 - s * 4).toFixed(1)},${(182 + s * 50 + c * 4).toFixed(1)} L${(150 + c * 96 - s * 15).toFixed(1)},${(182 + s * 92 + c * 15).toFixed(1)} L${(150 + c * 96 + s * 15).toFixed(1)},${(182 + s * 92 - c * 15).toFixed(1)} L${(150 + c * 50 + s * 4).toFixed(1)},${(182 + s * 50 - c * 4).toFixed(1)} Z" fill="${cols[i][0]}" opacity=".32"/>`; })}
</g>
<g id="notecount-hero">
${repeat(6, note)}
<g transform="translate(150 182) rotate(-6)">
<rect x="-50" y="-50" width="100" height="100" rx="24" fill="#7df9ff" opacity=".7" filter="url(#notecount-blur)"/>
<rect x="-46" y="-46" width="92" height="92" rx="22" fill="#12041f" opacity=".5" transform="translate(5 9)"/>
<rect x="-46" y="-46" width="92" height="92" rx="22" fill="url(#notecount-tile)" stroke="#aefcff" stroke-width="2.4"/>
<path d="M-46,-24 a22,22 0 0 1 22,-22 h48 a22,22 0 0 1 22,22 v12 q-46,-18 -92,14 Z" fill="#fff" opacity=".14"/>
<text x="0" y="27" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="76" fill="url(#notecount-num)">6</text>
</g>
${repeat(12, () => { const a = rnd() * 6.28, d = 60 + rnd() * 80; return `<circle cx="${(150 + Math.cos(a) * d).toFixed(0)}" cy="${(182 + Math.sin(a) * d).toFixed(0)}" r="${(rnd() * 2 + 0.8).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.6 + 0.35).toFixed(2)}"/>`; })}
</g>`;
};
