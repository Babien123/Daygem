/** Shatter: a white-hot swipe splits a flying gem clean in two, shards spraying, a lit bomb tumbling close by. */
export default ({ rnd, repeat }) => {
  const o = (k, r) => { const an = ((k * 45 + 22.5) * Math.PI) / 180; return `${(Math.cos(an) * r).toFixed(1)},${(Math.sin(an) * r).toFixed(1)}`; };
  const gem = repeat(8, (k) => { const m = ((k * 45 + 45) * Math.PI) / 180, l = 46 - 30 * (Math.cos(m) * 0.6 + Math.sin(m) * 0.8); return `<path d="M${o(k, 66)} L${o(k + 1, 66)} L${o(k + 1, 38)} L${o(k, 38)}Z" fill="hsl(${166 + k * 3},80%,${l.toFixed(0)}%)"/>`; }) + `<path d="M${repeat(8, (k) => `${k ? "L" : ""}${o(k, 38)} `)}Z" fill="url(#shatter-table)"/><path d="M${repeat(8, (k) => `${k ? "L" : ""}${o(k, 66)} `)}Z" fill="none" stroke="#eafff8" stroke-width="1.6" opacity=".85"/><path d="M${repeat(8, (k) => `${k ? "L" : ""}${o(k, 38)} `)}Z" fill="none" stroke="#fff" stroke-width="1" opacity=".6"/><path d="M-22,-20 L-6,-26 L-16,-6Z" fill="#fff" opacity=".7"/>`;
  const small = (x, y, s, r, c1, c2, c3) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><circle r="26" fill="${c2}" opacity=".25"/><path d="M-14,-4 L-7,-14 H7 L14,-4 L0,16Z" fill="${c2}"/><path d="M-14,-4 L-7,-14 H7 L14,-4Z" fill="${c1}"/><path d="M0,-4 L14,-4 L0,16Z" fill="${c3}"/><path d="M-14,-4 L-7,-14 H7 L14,-4 L0,16Z" fill="none" stroke="#fff" stroke-width="1" opacity=".7"/></g>`;
  const blade = "M10,286 Q150,176 290,70 Q162,196 10,286Z";
  return `<defs>
<radialGradient id="shatter-sky" cx="50%" cy="46%" r="85%"><stop offset="0" stop-color="#c2302e"/><stop offset=".5" stop-color="#6a1026"/><stop offset="1" stop-color="#1a0410"/></radialGradient>
<linearGradient id="shatter-table" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2fff6"/><stop offset=".45" stop-color="#4fe8c2"/><stop offset="1" stop-color="#0c8f86"/></linearGradient>
<radialGradient id="shatter-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#b6fff0" stop-opacity=".8"/><stop offset=".5" stop-color="#4fe8c2" stop-opacity=".22"/><stop offset="1" stop-color="#4fe8c2" stop-opacity="0"/></radialGradient>
<radialGradient id="shatter-bomb" cx="34%" cy="28%" r="80%"><stop offset="0" stop-color="#6a6580"/><stop offset=".5" stop-color="#231f30"/><stop offset="1" stop-color="#08060c"/></radialGradient>
<radialGradient id="shatter-fuse" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#ffe27a" stop-opacity=".9"/><stop offset="1" stop-color="#ff7a1c" stop-opacity="0"/></radialGradient>
<clipPath id="shatter-ca"><rect x="-110" y="-110" width="220" height="110" transform="rotate(-37)"/></clipPath>
<clipPath id="shatter-cb"><rect x="-110" y="0" width="220" height="110" transform="rotate(-37)"/></clipPath>
<filter id="shatter-blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="shatter-bg">
<rect width="300" height="400" fill="url(#shatter-sky)"/>
<g stroke="#ffb9a8" stroke-linecap="round">${repeat(24, () => `<path d="M${(rnd() * 300).toFixed(0)},${(rnd() * 400).toFixed(0)} v${(rnd() * 44 + 10).toFixed(0)}" stroke-width="${(rnd() * 1.6 + 0.5).toFixed(1)}" opacity="${(rnd() * 0.2 + 0.05).toFixed(2)}"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#ffe3da" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="shatter-mid">
<circle cx="148" cy="180" r="140" fill="url(#shatter-halo)"/>
${small(54, 86, 1.1, -18, "#fff3c2", "#ffb62e", "#a85a00")}${small(246, 250, 0.9, 24, "#e5dcff", "#9a7bff", "#4a2fb0")}${small(228, 44, 0.75, 12, "#ffd9f0", "#ff5fb0", "#a3175f")}
<g transform="translate(66 268) rotate(-16)"><circle r="40" fill="#ff3a3a" opacity=".22"/><circle r="27" fill="url(#shatter-bomb)" stroke="#ff5a5a" stroke-width="2.4"/><path d="M-17,-9 A20,20 0 0 1 -4,-19" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/><rect x="-7" y="-36" width="14" height="11" rx="2" fill="#3a3548" stroke="#8a84a0" stroke-width="1"/><path d="M0,-36 q4,-14 18,-12" fill="none" stroke="#e0b070" stroke-width="2.6" stroke-linecap="round"/><circle cx="19" cy="-48" r="17" fill="url(#shatter-fuse)"/><g stroke="#ffe27a" stroke-width="1.8" stroke-linecap="round"><path d="M19,-62 v-7 M31,-56 l6,-5 M33,-45 h8 M8,-58 l-5,-6"/></g></g>
<path d="${blade}" fill="#fff" opacity=".5" filter="url(#shatter-blur)"/>
</g>
<g id="shatter-hero">
<g transform="translate(160 206) rotate(6)"><g clip-path="url(#shatter-cb)">${gem}</g></g>
<g transform="translate(136 152) rotate(-7)"><g clip-path="url(#shatter-ca)">${gem}</g></g>
<path d="M82,192 L190,110" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".9"/><path d="M108,246 L212,166" stroke="#d4fff4" stroke-width="2" stroke-linecap="round" opacity=".8"/>
<path d="M10,286 Q150,176 290,70" fill="none" stroke="#ffe9c9" stroke-width="16" stroke-linecap="round" opacity=".28"/>
<path d="${blade}" fill="#fff"/>
<g fill="url(#shatter-table)" stroke="#fff" stroke-width=".8">${repeat(14, (i) => { const t = rnd(), x = 70 + t * 170 + (rnd() - 0.5) * 30, y = 236 - t * 130 + (rnd() - 0.5) * 70, s = 3 + rnd() * 7; return `<path d="M${x.toFixed(1)},${(y - s).toFixed(1)} l${s.toFixed(1)},${(s * 0.7).toFixed(1)} l${(-s * 0.7).toFixed(1)},${s.toFixed(1)}Z" opacity="${(0.6 + rnd() * 0.4).toFixed(2)}" transform="rotate(${(rnd() * 360).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`; })}</g>
<g stroke="#fff" stroke-linecap="round" stroke-width="2" opacity=".9"><path d="M262,74 l14,-22 M272,92 l20,-8 M250,66 l2,-18"/></g>
<circle cx="150" cy="180" r="5" fill="#fff"/>
</g>`;
};
