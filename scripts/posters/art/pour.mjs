/** Pour: a stream filling a curvy glass, the surface racing up to the target line. */
export default ({ rnd, repeat }) => {
  const L = "M106,84 C102,124 80,156 84,196 C88,240 132,252 143,268", R = "L157,268 C168,252 212,240 216,196 C220,156 198,124 194,84";
  const glass = `${L} ${R}Z`, sy = 158, ty = 138;
  return `<defs>
<radialGradient id="pour-sky" cx="50%" cy="40%" r="92%"><stop offset="0" stop-color="#27356e"/><stop offset=".5" stop-color="#101638"/><stop offset="1" stop-color="#04050f"/></radialGradient>
<radialGradient id="pour-bokeh"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".8" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<radialGradient id="pour-halo"><stop offset="0" stop-color="#ffb05a" stop-opacity=".75"/><stop offset=".5" stop-color="#ff6a4a" stop-opacity=".2"/><stop offset="1" stop-color="#ff6a4a" stop-opacity="0"/></radialGradient>
<linearGradient id="pour-liq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe27a"/><stop offset=".3" stop-color="#ffab3a"/><stop offset="1" stop-color="#e0401e"/></linearGradient>
<linearGradient id="pour-edge" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#b9c8ff" stop-opacity=".6"/><stop offset="1" stop-color="#7a8cd8" stop-opacity=".8"/></linearGradient>
<linearGradient id="pour-stream" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff3c0"/><stop offset=".5" stop-color="#ffc24a"/><stop offset="1" stop-color="#e8701e"/></linearGradient>
<linearGradient id="pour-bottle" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fe0b0"/><stop offset=".3" stop-color="#1f7a5a"/><stop offset="1" stop-color="#06281e"/></linearGradient>
<clipPath id="pour-in"><path d="${glass}"/></clipPath>
<filter id="pour-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="pour-bg">
<rect width="300" height="400" fill="url(#pour-sky)"/>
${repeat(16, (i) => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 300).toFixed(0)}" r="${(6 + rnd() * 20).toFixed(0)}" fill="url(#pour-bokeh)" opacity="${(rnd() * 0.22 + 0.06).toFixed(2)}"/>`)}
<g fill="#ff9a5a" opacity=".5">${repeat(10, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 280).toFixed(0)}" r="${(3 + rnd() * 9).toFixed(0)}" opacity="${(rnd() * 0.3 + 0.08).toFixed(2)}"/>`)}</g>
<path d="M0,318 H300 V400 H0Z" fill="#070814"/><path d="M0,318 H300" stroke="#8a9cff" stroke-width="1" opacity=".4"/>
</g>
<g id="pour-mid">
<circle cx="150" cy="196" r="150" fill="url(#pour-halo)"/>
<ellipse cx="150" cy="314" rx="78" ry="10" fill="#010208" opacity=".7"/>
<ellipse cx="150" cy="318" rx="46" ry="6" fill="#ff8a3a" opacity=".3"/>
<g transform="rotate(24 236 40)"><rect x="196" y="26" width="64" height="26" rx="4" fill="url(#pour-bottle)"/><rect x="250" y="8" width="90" height="62" rx="14" fill="url(#pour-bottle)"/><rect x="190" y="23" width="12" height="32" rx="3" fill="#0a3a2a" stroke="#7fe0b0" stroke-width="1"/><rect x="200" y="29" width="56" height="2.4" rx="1.2" fill="#fff" opacity=".7"/></g>
</g>
<g id="pour-hero">
<path d="${glass}" fill="#c9d6ff" opacity=".1"/>
<g clip-path="url(#pour-in)">
<rect x="70" y="${sy}" width="160" height="120" fill="url(#pour-liq)"/>
<ellipse cx="150" cy="${sy}" rx="68" ry="7" fill="#fff1b0"/>
<ellipse cx="150" cy="${sy + 1}" rx="60" ry="4.5" fill="#ffc85a"/>
<path d="M84,${sy} h18 v112 h-18z" fill="#fff" opacity=".22"/>
<path d="M196,${sy} h24 v112 h-24z" fill="#7a1408" opacity=".3"/>
${repeat(16, () => `<circle cx="${(100 + rnd() * 100).toFixed(0)}" cy="${(sy + 10 + rnd() * 80).toFixed(0)}" r="${(rnd() * 3 + 1).toFixed(1)}" fill="none" stroke="#fff6d0" stroke-width="1" opacity="${(rnd() * 0.5 + 0.3).toFixed(2)}"/>`)}
<path d="M144,${sy} c-10,26 -16,44 4,60 c16,-18 12,-36 8,-60z" fill="#fff3c0" opacity=".45"/>
</g>
<path d="M190,34 C168,36 152,56 150,${sy}" fill="none" stroke="#ffb43a" stroke-width="16" stroke-linecap="round" opacity=".4" filter="url(#pour-blur)"/>
<path d="M192,31 C164,32 144,58 144,${sy} h12 C156,70 172,44 194,41Z" fill="url(#pour-stream)"/>
<path d="M186,34 C164,38 148,62 147,${sy - 6}" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>
<g fill="#ffe08a">${repeat(9, (i) => { const a = (-160 + i * 17) * 0.01745, q = 14 + rnd() * 20; return `<circle cx="${(150 + Math.cos(a) * q * 1.3).toFixed(0)}" cy="${(sy - 4 + Math.sin(a) * q).toFixed(0)}" r="${(rnd() * 2.4 + 1.2).toFixed(1)}"/>`; })}</g>
<path d="M130,${sy - 2} q8,-16 14,0 M156,${sy - 2} q8,-18 16,0" fill="#ffe9a0"/>
<path d="${L}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
<path d="M194,84 C198,124 220,156 216,196 C212,240 168,252 157,268" fill="none" stroke="#8fa2f0" stroke-width="2.4" stroke-linecap="round" opacity=".85"/>
<path d="M112,100 C110,128 92,156 93,192 C94,214 104,230 118,242" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".28"/>
<path d="M203,150 C208,170 208,196 200,214" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>
<ellipse cx="150" cy="84" rx="44" ry="6" fill="none" stroke="url(#pour-edge)" stroke-width="2.4"/>
<path d="M143,268 h14 v30 h-14z" fill="#c9d6ff" opacity=".3"/><path d="M144.5,268 v30" stroke="#fff" stroke-width="1.6" opacity=".9"/>
<ellipse cx="150" cy="302" rx="42" ry="7" fill="#c9d6ff" opacity=".25" stroke="#fff" stroke-width="1.6"/>
<path d="M64,${ty} H236" stroke="#7dffc8" stroke-width="8" opacity=".3" stroke-linecap="round"/>
<path d="M64,${ty} H236" stroke="#b8ffe0" stroke-width="2.6" stroke-dasharray="9 6" stroke-linecap="round"/>
<path d="M52,${ty - 8} l12,8 l-12,8z M248,${ty - 8} l-12,8 l12,8z" fill="#7dffc8"/>
</g>`;
};
