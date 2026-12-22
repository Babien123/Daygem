/** Checkout: a dart thuds into the double ring of a dartboard, 87 left on the chalk slate. */
export default ({ rnd, repeat }) => {
  const F = `font-family="Arial, Helvetica, sans-serif" font-weight="900" text-anchor="middle"`;
  const cx = 150, cy = 176, R = 108;
  const p = (deg, r) => `${(Math.cos((deg - 90) * Math.PI / 180) * r).toFixed(1)},${(Math.sin((deg - 90) * Math.PI / 180) * r).toFixed(1)}`;
  const wedge = (i, r0, r1) => `M${p(i * 18 - 9, r0)} L${p(i * 18 - 9, r1)} A${r1},${r1} 0 0 1 ${p(i * 18 + 9, r1)} L${p(i * 18 + 9, r0)} A${r0},${r0} 0 0 0 ${p(i * 18 - 9, r0)}Z`;
  const dash = (r, w, col) => `<circle r="${r}" fill="none" stroke="${col}" stroke-width="${w}" stroke-dasharray="${(Math.PI * r / 10).toFixed(2)}" transform="rotate(9)"/>`;
  const ring = (r, w) => `<circle r="${r}" fill="none" stroke="#ef3340" stroke-width="${w}"/>${dash(r, w, "#17b866")}`;
  // dart tip lands in double 16 (bottom-left): sector index 13 on a standard board (20 1 18 4 13 6 10 15 2 17 3 19 7 16 ...)
  const hit = p(13 * 18, 91).split(",").map(Number);
  return `<defs>
<radialGradient id="checkout-sky" cx="50%" cy="40%" r="88%"><stop offset="0" stop-color="#7a4a1e"/><stop offset=".42" stop-color="#3a1d10"/><stop offset="1" stop-color="#0a0504"/></radialGradient>
<radialGradient id="checkout-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".7"/><stop offset=".6" stop-color="#ffc45a" stop-opacity=".2"/><stop offset="1" stop-color="#ffc45a" stop-opacity="0"/></radialGradient>
<radialGradient id="checkout-shade" cx="32%" cy="24%" r="90%"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>
<linearGradient id="checkout-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a4a52"/><stop offset=".4" stop-color="#17171c"/><stop offset="1" stop-color="#020203"/></linearGradient>
<linearGradient id="checkout-barrel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff8dc"/><stop offset=".45" stop-color="#e0a63a"/><stop offset="1" stop-color="#6a3c08"/></linearGradient>
<linearGradient id="checkout-flight" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8df0ff"/><stop offset="1" stop-color="#1668d8"/></linearGradient>
<radialGradient id="checkout-spark" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#fff3a6" stop-opacity=".8"/><stop offset="1" stop-color="#ffd24a" stop-opacity="0"/></radialGradient>
<filter id="checkout-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="checkout-bg">
<rect width="300" height="400" fill="url(#checkout-sky)"/>
<g stroke="#ffd9a0" stroke-width="1" opacity=".08">${repeat(13, (i) => `<path d="M${i * 25},0 V400"/>`)}${repeat(9, (i) => `<path d="M0,${20 + i * 47} H300" opacity=".6"/>`)}</g>
${repeat(28, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#ffe9c4" opacity="${(rnd() * 0.45 + 0.08).toFixed(2)}"/>`)}
</g>
<g id="checkout-mid">
<circle cx="${cx}" cy="${cy}" r="168" fill="url(#checkout-halo)"/>
<circle cx="${cx + 6}" cy="${cy + 12}" r="${R + 16}" fill="#000" opacity=".6" filter="url(#checkout-blur)"/>
<g transform="translate(${cx} ${cy})">
<circle r="${R + 14}" fill="url(#checkout-rim)"/>
<circle r="${R + 13}" fill="none" stroke="#fff" stroke-width="1.2" opacity=".35"/>
<circle r="${R}" fill="#f3e2b8"/>${dash(R / 2, R, "#1b1b20")}
${ring(R - 6, 12)}${ring(57.5, 11)}
<g fill="none" stroke="#d9dde6" stroke-width="1" opacity=".75">${[R, R - 12, 63, 52].map((r) => `<circle r="${r}"/>`).join("")}<path d="${repeat(10, (i) => `M${p(i * 18 + 9, R)} L${p(i * 18 + 189, R)}`)}"/></g>
<circle r="15" fill="#17b866" stroke="#d9dde6" stroke-width="1"/><circle r="6.5" fill="#ef3340" stroke="#d9dde6" stroke-width="1"/>
<circle r="${R}" fill="url(#checkout-shade)"/>
<path d="M${p(-62, R + 9)} A${R + 9},${R + 9} 0 0 1 ${p(8, R + 9)}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".6"/>
</g>
</g>
<g id="checkout-hero">
<g transform="translate(${(cx + hit[0]).toFixed(1)} ${(cy + hit[1]).toFixed(1)})">
<path d="${wedge(13, R - 12, R)}" transform="translate(${-hit[0]} ${-hit[1]})" fill="#fff6a8" opacity=".85"/>
<circle r="46" fill="url(#checkout-spark)"/>
<g stroke="#fff6cf" stroke-linecap="round">${repeat(11, (i) => { const a = (i * 32.7 + 200) * Math.PI / 180, r0 = 13, r1 = 22 + (i % 3) * 9; return `<path d="M${(Math.cos(a) * r0).toFixed(1)},${(Math.sin(a) * r0).toFixed(1)} L${(Math.cos(a) * r1).toFixed(1)},${(Math.sin(a) * r1).toFixed(1)}" stroke-width="${i % 3 ? 1.8 : 3}"/>`; })}</g>
<g transform="rotate(-38)">
${repeat(4, (i) => `<path d="M150,${-30 - i * 9} L${230 + i * 14},${-34 - i * 12}" stroke="#fff" stroke-width="${2.4 - i * 0.4}" stroke-linecap="round" opacity="${(0.3 - i * 0.06).toFixed(2)}"/><path d="M150,${30 + i * 9} L${230 + i * 14},${34 + i * 12}" stroke="#fff" stroke-width="${2.4 - i * 0.4}" stroke-linecap="round" opacity="${(0.3 - i * 0.06).toFixed(2)}"/>`)}
<path d="M0,0 L34,-2.2 V2.2Z" fill="#e8edf5"/>
<rect x="32" y="-7.5" width="58" height="15" rx="6" fill="url(#checkout-barrel)" stroke="#3d2206" stroke-width="1"/>
<g stroke="#5a3408" stroke-width="1.6" opacity=".7">${repeat(7, (i) => `<path d="M${42 + i * 6},-7 v14"/>`)}</g>
<path d="M36,-4.6 H86" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".85"/>
<rect x="90" y="-3" width="44" height="6" rx="2" fill="#23252e"/><path d="M92,-1.6 H132" stroke="#9aa3b5" stroke-width="1" opacity=".8"/>
<path d="M124,0 L140,-30 H176 L164,0 L176,30 H140Z" fill="url(#checkout-flight)" stroke="#063a8a" stroke-width="1"/>
<path d="M124,0 H166" stroke="#e6fbff" stroke-width="2.4"/><path d="M141,-28 H172" stroke="#fff" stroke-width="1.6" opacity=".8" stroke-linecap="round"/>
</g></g>
<g transform="translate(232 62) rotate(7)">
<rect x="-34" y="-22" width="68" height="50" rx="7" fill="#000" opacity=".5" transform="translate(3 5)"/>
<rect x="-34" y="-25" width="68" height="50" rx="7" fill="#6b4320"/><rect x="-30" y="-21" width="60" height="42" rx="4" fill="#16251f" stroke="#2f4a3e" stroke-width="1"/>
<text y="13" font-size="34" fill="#f4f1e4" ${F}>87</text>
<path d="M-32,-12 V-19 Q-32,-23 -28,-23 H10" fill="none" stroke="#d9a868" stroke-width="1.4" stroke-linecap="round"/>
</g>
${repeat(12, () => `<circle cx="${(30 + rnd() * 240).toFixed(0)}" cy="${(40 + rnd() * 250).toFixed(0)}" r="${(rnd() * 1.8 + 0.6).toFixed(1)}" fill="#fff3c2" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
