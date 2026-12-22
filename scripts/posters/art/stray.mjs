/** Stray: a silver shoal of darts streaming one way through deep water, and one golden dart cutting straight against it. */
export default ({ rnd, repeat }) => {
  const shoal = [];
  for (let r = 0; r < 9; r++) for (let c = 0; c < 6; c++) {
    const x = -6 + c * 58 + (r % 2) * 28 + (rnd() - 0.5) * 22, y = 26 + r * 37 + (rnd() - 0.5) * 16 - c * 5;
    const s = 0.7 + rnd() * 0.75;
    if (Math.hypot(x - 150, y - 182) < 62) continue;
    shoal.push([x, y, s, -13 + (rnd() - 0.5) * 12 + Math.sin(y / 60) * 6]);
  }
  shoal.sort((a, b) => a[2] - b[2]);
  const draw = (d) => `<use href="#stray-d" transform="translate(${d[0].toFixed(0)} ${d[1].toFixed(0)}) rotate(${d[3].toFixed(0)}) scale(${d[2].toFixed(2)})" opacity="${Math.min(1, 0.3 + (d[2] - 0.7) * 1.0).toFixed(2)}"/>`;
  return `<defs>
<g id="stray-d"><path d="M-14,0 h-22" stroke="#c9f4ff" stroke-width="1.6" stroke-linecap="round" opacity=".35"/><path d="M15,0 L-11,-9 L-5,0 Z" fill="url(#stray-s1)"/><path d="M15,0 L-11,9 L-5,0 Z" fill="url(#stray-s2)"/></g>
<radialGradient id="stray-sea" cx="40%" cy="38%" r="95%"><stop offset="0" stop-color="#14a9c9"/><stop offset=".42" stop-color="#0a5a94"/><stop offset="1" stop-color="#030f2c"/></radialGradient>
<linearGradient id="stray-ray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6fbff" stop-opacity=".3"/><stop offset="1" stop-color="#d6fbff" stop-opacity="0"/></linearGradient>
<linearGradient id="stray-s1" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a9dcf0"/><stop offset="1" stop-color="#ffffff"/></linearGradient>
<linearGradient id="stray-s2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#63aee0"/><stop offset="1" stop-color="#b4e2f8"/></linearGradient>
<linearGradient id="stray-g1" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffcf52"/><stop offset="1" stop-color="#fffbe0"/></linearGradient>
<linearGradient id="stray-g2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e0661c"/><stop offset="1" stop-color="#ffb52e"/></linearGradient>
<linearGradient id="stray-trail" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffcf52" stop-opacity="0"/><stop offset="1" stop-color="#ffe9a0" stop-opacity=".9"/></linearGradient>
<radialGradient id="stray-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".85"/><stop offset=".45" stop-color="#ffb52e" stop-opacity=".28"/><stop offset="1" stop-color="#ffb52e" stop-opacity="0"/></radialGradient>
<filter id="stray-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<g id="stray-bg">
<rect width="300" height="400" fill="url(#stray-sea)"/>
${repeat(5, (i) => `<path d="M${30 + i * 52},-10 l${26 + i * 4},0 l${-50 + i * 6},${300 + i * 20} l${-36},0 Z" fill="url(#stray-ray)" opacity="${(0.32 - i * 0.04).toFixed(2)}"/>`)}
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.6 + 0.4).toFixed(1)}" fill="#d6fbff" opacity="${(rnd() * 0.4 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="stray-mid">
${shoal.filter((d) => d[2] < 1.15).map(draw).join("")}
<circle cx="150" cy="182" r="120" fill="url(#stray-halo)"/>
<g fill="none" stroke="#ffe9a0" opacity=".5">${repeat(3, (i) => `<ellipse cx="150" cy="182" rx="${58 + i * 20}" ry="${50 + i * 17}" stroke-width="${1.6 - i * 0.4}" opacity="${1 - i * 0.3}"/>`)}</g>
</g>
<g id="stray-hero">
${shoal.filter((d) => d[2] >= 1.15).map(draw).join("")}
<g transform="translate(146 184) rotate(162)">
<path d="M-24,-15 L-170,-3 L-170,3 L-24,15 Z" fill="url(#stray-trail)" opacity=".6"/>
<g stroke="#fff3c2" stroke-linecap="round" opacity=".8"><path d="M-50,-20 h-38" stroke-width="2.4"/><path d="M-56,20 h-46" stroke-width="2"/><path d="M-70,0 h-50" stroke-width="3"/></g>
<path d="M56,0 L-40,-34 L-18,0 L-40,34 Z" fill="#031530" opacity=".55" filter="url(#stray-blur)" transform="translate(-6 -12)"/>
<path d="M56,0 L-40,-34 L-18,0 Z" fill="url(#stray-g2)"/><path d="M56,0 L-40,34 L-18,0 Z" fill="url(#stray-g1)"/>
<path d="M50,0 L-17,0" stroke="#fff" stroke-width="1.4" opacity=".7"/>
<path d="M48,5 L-34,32" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".9"/>
</g>
${repeat(8, () => { const a = rnd() * 6.28, d = 50 + rnd() * 40; return `<circle cx="${(150 + Math.cos(a) * d).toFixed(0)}" cy="${(182 + Math.sin(a) * d).toFixed(0)}" r="${(rnd() * 2 + 0.8).toFixed(1)}" fill="#fff6d6" opacity="${(rnd() * 0.5 + 0.4).toFixed(2)}"/>`; })}
</g>`;
};
