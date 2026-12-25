/** Hunch: eight name plates, two of five clues lit, and a magnifying glass closing in on the one that glows. */
export default ({ rnd, repeat }) => {
  const TW = 104, TH = 44, xs = [40, 156], ys = [72, 124, 176, 228];
  const tile = (x, y, hot) => `<rect x="${x}" y="${y + 5}" width="${TW}" height="${TH}" rx="11" fill="${hot ? "#8a4a08" : "#16041c"}"/><rect x="${x}" y="${y}" width="${TW}" height="${TH}" rx="11" fill="url(#hunch-${hot ? "gold" : "tile"})" stroke="${hot ? "#fffbe0" : "#e89ab8"}" stroke-width="${hot ? 2 : 1}"/><path d="M${x + 12},${y + 2.2} h${TW - 44}" stroke="#fff" stroke-width="1.300" stroke-linecap="round" opacity="${hot ? 0.9 : 0.5}"/><circle cx="${x + 20}" cy="${y + 22}" r="9" fill="${hot ? "#6a3606" : "#ffd0e0"}" opacity="${hot ? 0.7 : 0.4}"/><rect x="${x + 36}" y="${y + 15}" width="${hot ? 54 : 40 + ((x + y) % 3) * 8}" height="6" rx="3" fill="${hot ? "#6a3606" : "#ffd0e0"}" opacity="${hot ? 0.75 : 0.45}"/><rect x="${x + 36}" y="${y + 26}" width="30" height="4" rx="2" fill="${hot ? "#6a3606" : "#ffd0e0"}" opacity="${hot ? 0.5 : 0.25}"/>`;
  const L = [196, 150, 62];
  return `<defs>
<radialGradient id="hunch-sky" cx="60%" cy="36%" r="90%"><stop offset="0" stop-color="#c2304a"/><stop offset=".45" stop-color="#5e1238"/><stop offset="1" stop-color="#12030f"/></radialGradient>
<radialGradient id="hunch-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe08a" stop-opacity=".9"/><stop offset=".5" stop-color="#ffb04a" stop-opacity=".25"/><stop offset="1" stop-color="#ffb04a" stop-opacity="0"/></radialGradient>
<linearGradient id="hunch-tile" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a2c60"/><stop offset="1" stop-color="#3a0f3a"/></linearGradient>
<linearGradient id="hunch-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff8cc"/><stop offset=".45" stop-color="#ffd04a"/><stop offset="1" stop-color="#e88a1a"/></linearGradient>
<linearGradient id="hunch-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".4" stop-color="#c8d0f0"/><stop offset="1" stop-color="#4a4a80"/></linearGradient>
<linearGradient id="hunch-handle" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6a4ae0"/><stop offset="1" stop-color="#1c0f5a"/></linearGradient>
<radialGradient id="hunch-glass" cx="34%" cy="28%" r="85%"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".4" stop-color="#ffe9c0" stop-opacity=".1"/><stop offset="1" stop-color="#3a0f3a" stop-opacity=".4"/></radialGradient>
<clipPath id="hunch-clip"><circle cx="${L[0]}" cy="${L[1]}" r="${L[2] - 5}"/></clipPath>
<filter id="hunch-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="hunch-bg">
<rect width="300" height="400" fill="url(#hunch-sky)"/>
<g fill="none" stroke="#ffb0c8" stroke-width=".8" opacity=".16">${repeat(9, (i) => `<circle cx="${L[0]}" cy="${L[1]}" r="${70 + i * 26}"/>`)}</g>
${repeat(28, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#ffe0e8" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="hunch-mid">
<ellipse cx="150" cy="318" rx="118" ry="13" fill="#0a0208" opacity=".6"/>
${repeat(5, (i) => `<rect x="${86 + i * 27}" y="38" width="20" height="12" rx="6" fill="${i < 2 ? "url(#hunch-gold)" : "#3a0f3a"}" stroke="${i < 2 ? "#fffbe0" : "#e89ab8"}" stroke-width="1" opacity="${i < 2 ? 1 : 0.8}"/>`)}
<circle cx="109" cy="44" r="20" fill="url(#hunch-halo)" opacity=".7"/>
${ys.map((y, r) => xs.map((x, c) => (r === 1 && c === 1 ? "" : tile(x, y, false))).join("")).join("")}
<circle cx="208" cy="146" r="110" fill="url(#hunch-halo)"/>
${tile(xs[1], ys[1], true)}
</g>
<g id="hunch-hero">
<path d="M150,196 L98,262" stroke="#0a0208" stroke-width="20" stroke-linecap="round" opacity=".45" transform="translate(6 9)"/>
<path d="M150,196 L98,262" stroke="url(#hunch-handle)" stroke-width="19" stroke-linecap="round"/>
<path d="M144,196 L96,256" stroke="#b8a8ff" stroke-width="2.400" stroke-linecap="round" opacity=".8"/>
<path d="M158,186 L146,202" stroke="url(#hunch-rim)" stroke-width="15"/>
<circle cx="${L[0]}" cy="${L[1]}" r="${L[2]}" fill="#0a0208" opacity=".45" transform="translate(6 9)"/>
<circle cx="${L[0]}" cy="${L[1]}" r="${L[2] - 5}" fill="#4a1040"/>
<g clip-path="url(#hunch-clip)">
<circle cx="${L[0]}" cy="${L[1]}" r="70" fill="url(#hunch-halo)"/>
<rect x="${xs[1]}" y="${ys[1]}" width="${TW}" height="${TH}" rx="11" fill="#ffb020" filter="url(#hunch-blur)" transform="translate(${L[0]} ${L[1]}) scale(1.5) translate(-208 -146)"/>
<g transform="translate(${L[0]} ${L[1]}) scale(1.5) translate(-208 -146)">${tile(xs[1], ys[1], true)}${tile(xs[1], ys[0], false)}${tile(xs[1], ys[2], false)}</g>
</g>
<circle cx="${L[0]}" cy="${L[1]}" r="${L[2] - 5}" fill="url(#hunch-glass)"/>
<circle cx="${L[0]}" cy="${L[1]}" r="${L[2] - 2}" fill="none" stroke="url(#hunch-rim)" stroke-width="8"/>
<circle cx="${L[0]}" cy="${L[1]}" r="${L[2] + 2.5}" fill="none" stroke="#fff" stroke-width="1.200" opacity=".7"/>
<path d="M152,128 a50,50 0 0 1 30,-26" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>
<circle cx="150" cy="142" r="3" fill="#fff" opacity=".8"/>
<g stroke="#fff3c9" stroke-linecap="round" stroke-width="2.600"><path d="M252,96 l10,-9 M262,116 l14,-4 M236,84 l4,-13"/></g>
${repeat(10, () => `<circle cx="${(150 + rnd() * 130).toFixed(0)}" cy="${(60 + rnd() * 150).toFixed(0)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#fff3c0" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
