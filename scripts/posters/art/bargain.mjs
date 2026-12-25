/** Bargain: a swinging price tag, $80 struck out, a "-25%" sticker slapped on, new price $60. */
export default ({ rnd, repeat }) => {
  const F = `font-family="Arial, Helvetica, sans-serif" font-weight="900" text-anchor="middle"`;
  const burst = repeat(16, (i) => { const a = (i * 22.5) * Math.PI / 180, b = ((i + 0.5) * 22.5) * Math.PI / 180; return `${i ? "L" : "M"}${(Math.cos(a) * 52).toFixed(1)},${(Math.sin(a) * 52).toFixed(1)} L${(Math.cos(b) * 43).toFixed(1)},${(Math.sin(b) * 43).toFixed(1)} `; }) + "Z";
  const tag = "M0,-92 L62,-52 Q70,-46 70,-36 V96 Q70,112 54,112 H-54 Q-70,112 -70,96 V-36 Q-70,-46 -62,-52Z";
  return `<defs>
<radialGradient id="bargain-sky" cx="48%" cy="40%" r="88%"><stop offset="0" stop-color="#23b0b8"/><stop offset=".42" stop-color="#0d5c78"/><stop offset="1" stop-color="#03141f"/></radialGradient>
<radialGradient id="bargain-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff6c9" stop-opacity=".85"/><stop offset=".5" stop-color="#ffe27a" stop-opacity=".22"/><stop offset="1" stop-color="#ffe27a" stop-opacity="0"/></radialGradient>
<linearGradient id="bargain-tag" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#fff0cf"/><stop offset="1" stop-color="#f0bf7c"/></linearGradient>
<linearGradient id="bargain-tagd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c98a4a"/><stop offset="1" stop-color="#6e3b14"/></linearGradient>
<radialGradient id="bargain-red" cx="34%" cy="26%" r="90%"><stop offset="0" stop-color="#ffa48f"/><stop offset=".45" stop-color="#ff3d4f"/><stop offset="1" stop-color="#a80f2e"/></radialGradient>
<linearGradient id="bargain-ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff7d1"/><stop offset=".5" stop-color="#ffc640"/><stop offset="1" stop-color="#a65c0c"/></linearGradient>
<filter id="bargain-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="bargain-bg">
<rect width="300" height="400" fill="url(#bargain-sky)"/>
<g stroke="#bff6ff" stroke-width="1" opacity=".1">${repeat(16, (i) => { const a = (i * 22.5) * Math.PI / 180; return `<path d="M150,160 L${(150 + Math.cos(a) * 420).toFixed(0)},${(160 + Math.sin(a) * 420).toFixed(0)}"/>`; })}</g>
<g fill="none" stroke="#d2fbff" opacity=".1">${repeat(5, (i) => `<circle cx="150" cy="160" r="${70 + i * 44}"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#e6fdff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="bargain-mid">
<circle cx="150" cy="170" r="152" fill="url(#bargain-halo)"/>
<ellipse cx="150" cy="322" rx="112" ry="14" fill="#010a10" opacity=".55"/>
<g fill="none" stroke="#fff" stroke-linecap="round">${repeat(4, (i) => `<path d="M${52 - i * 9},${96 + i * 5} Q${28 - i * 8},${190} ${66 - i * 9},${286 - i * 5}" stroke-width="${3.4 - i * 0.6}" opacity="${(0.34 - i * 0.07).toFixed(2)}"/>`)}</g>
<path d="M200,-6 C190,34 146,66 161,114" fill="none" stroke="#06202b" stroke-width="5" stroke-linecap="round" opacity=".5" transform="translate(4 5)"/>
<path d="M200,-6 C190,34 146,66 161,114" fill="none" stroke="#ffe9b8" stroke-width="3.2" stroke-linecap="round"/>
</g>
<g id="bargain-hero">
<g transform="translate(150 172) rotate(11)">
<path d="${tag}" fill="#03141c" opacity=".55" filter="url(#bargain-blur)" transform="translate(8 14)"/>
<path d="${tag}" fill="url(#bargain-tagd)" transform="translate(0 8)"/>
<path d="${tag}" fill="url(#bargain-tag)"/>
<path d="${tag}" fill="none" stroke="#fff" stroke-width="2" opacity=".9" transform="scale(.975)"/>
<path d="M-56,90 V-30 Q-56,-40 -50,-44 L0,-76 L40,-50Z" fill="#fff" opacity=".4"/>
<path d="M-54,36 H54" stroke="#c99a62" stroke-width="1.6" stroke-dasharray="3 5" opacity=".8"/>
<circle cy="-58" r="14" fill="url(#bargain-ring)"/><circle cy="-58" r="8" fill="#0b4a5e"/><path d="M-10,-64 A12,12 0 0 1 4,-70" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>
<text x="-6" y="16" font-size="40" fill="#9a8468" ${F}>$80</text>
<path d="M-50,10 L38,-12" stroke="#ff3d4f" stroke-width="6" stroke-linecap="round"/>
<text x="0" y="92" font-size="56" fill="#16303a" ${F}>$60</text>
</g>
<g transform="translate(222 122) rotate(-14)">
${repeat(3, (i) => `<path d="${burst}" fill="#ffb3a6" opacity="${(0.2 - i * 0.05).toFixed(2)}" transform="translate(${(i + 1) * 9} ${-(i + 1) * 9})"/>`)}
<path d="${burst}" fill="#52061a" opacity=".6" transform="translate(4 7)"/>
<path d="${burst}" fill="url(#bargain-red)" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>
<path d="M-34,-12 Q-28,-34 -4,-38" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>
<text y="10" font-size="27" fill="#fff" ${F}>−25%</text>
</g>
<path d="M62,110 l4,11 l11,4 l-11,4 l-4,11 l-4,-11 l-11,-4 l11,-4Z" fill="#fff"/>
<path d="M256,226 l2.6,7 l7,2.6 l-7,2.6 l-2.6,7 l-2.6,-7 l-7,-2.6 l7,-2.6Z" fill="#fff" opacity=".9"/>
${repeat(14, () => `<circle cx="${(30 + rnd() * 240).toFixed(0)}" cy="${(40 + rnd() * 250).toFixed(0)}" r="${(rnd() * 2 + 0.7).toFixed(1)}" fill="#fff6c9" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
