/** Catch: a big emerald dropping into the catcher's tray, a gold gem and a rock raining down the other lanes. */
export default ({ rnd, repeat }) => {
  // faceted gem around 0,0 (20 wide, 22 tall), c = [lightest, light, mid, dark]
  const gem = (c) => `<path d="M-10,-4 L-5,-10 L5,-10 L10,-4 L0,12Z" fill="${c[2]}"/><path d="M-5,-10 L5,-10 L3,-4 L-3,-4Z" fill="${c[0]}"/><path d="M-10,-4 L-5,-10 L-3,-4Z" fill="${c[1]}"/><path d="M-3,-4 L3,-4 L0,12Z" fill="${c[1]}"/><path d="M3,-4 L10,-4 L0,12Z" fill="${c[3]}"/><path d="M5,-10 L10,-4 L3,-4Z" fill="${c[2]}"/><path d="M-10,-4 L-5,-10 L5,-10" fill="none" stroke="#fff" stroke-width=".35" stroke-linejoin="round" opacity=".9"/>`;
  const trail = (x, y, w, h, col, o) => repeat(5, (i) => `<path d="M${(x - w / 2 + (w / 4) * i).toFixed(0)},${y} v${-(h * (0.5 + rnd() * 0.5)).toFixed(0)}" stroke="${col}" stroke-width="${(w / 15).toFixed(1)}" stroke-linecap="round" opacity="${(o * (0.5 + rnd() * 0.5)).toFixed(2)}"/>`);
  return `<defs>
<radialGradient id="catch-sky" cx="50%" cy="40%" r="85%"><stop offset="0" stop-color="#3b2a8c"/><stop offset=".5" stop-color="#1a1150"/><stop offset="1" stop-color="#07041c"/></radialGradient>
<radialGradient id="catch-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#6dffc0" stop-opacity=".7"/><stop offset=".5" stop-color="#22c98a" stop-opacity=".2"/><stop offset="1" stop-color="#22c98a" stop-opacity="0"/></radialGradient>
<linearGradient id="catch-lane" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9d8cff" stop-opacity="0"/><stop offset="1" stop-color="#9d8cff" stop-opacity=".2"/></linearGradient>
<linearGradient id="catch-tray" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd2b0"/><stop offset=".4" stop-color="#ff7a5c"/><stop offset="1" stop-color="#b3262f"/></linearGradient>
<linearGradient id="catch-rock" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9a93a8"/><stop offset=".5" stop-color="#5a5368"/><stop offset="1" stop-color="#2a2434"/></linearGradient>
<filter id="catch-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="catch-bg">
<rect width="300" height="400" fill="url(#catch-sky)"/>
<path d="M108,0 L192,0 L212,400 L88,400Z" fill="url(#catch-lane)"/>
<path d="M22,0 L100,0 L80,400 L-40,400Z M200,0 L278,0 L340,400 L220,400Z" fill="url(#catch-lane)" opacity=".5"/>
<g stroke="#b9adff" stroke-width="1.2" stroke-dasharray="3 7" opacity=".3"><path d="M104,0 L84,400 M196,0 L216,400"/></g>
<g stroke="#cfc6ff" stroke-linecap="round" opacity=".18">${repeat(16, () => `<path d="M${(rnd() * 300).toFixed(0)},${(rnd() * 340 - 20).toFixed(0)} v${(20 + rnd() * 60).toFixed(0)}" stroke-width="${(rnd() * 1.4 + 0.5).toFixed(1)}"/>`)}</g>
${repeat(26, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#e4deff" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="catch-mid">
<ellipse cx="150" cy="322" rx="112" ry="14" fill="#030210" opacity=".65"/>
<circle cx="150" cy="170" r="132" fill="url(#catch-halo)"/>
${trail(60, 84, 30, 70, "#ffe08a", 0.5)}
<g transform="translate(60 100) rotate(-14) scale(2.3)">${gem(["#fff7c4", "#ffe066", "#ffc21f", "#c47a08"])}</g>
<g transform="translate(246 118) rotate(18)">
<path d="M-22,-8 L-8,-26 L16,-22 L27,-2 L20,20 L-4,27 L-24,14Z" fill="#ff4b3a" opacity=".35" filter="url(#catch-blur)"/>
<path d="M-22,-8 L-8,-26 L16,-22 L27,-2 L20,20 L-4,27 L-24,14Z" fill="url(#catch-rock)" stroke="#ff5a48" stroke-width="2" stroke-linejoin="round"/>
<path d="M-22,-8 L-8,-26 L16,-22 L2,-6Z" fill="#fff" opacity=".2"/><path d="M2,-6 L27,-2 L20,20 L-4,27Z" fill="#000" opacity=".22"/>
</g>
${trail(246, 86, 34, 80, "#ff8a7a", 0.4)}
</g>
<g id="catch-hero">
${trail(150, 96, 92, 110, "#8dffd0", 0.55)}
<g transform="translate(150 158) rotate(8) scale(6)"><path d="M-10,-4 L-5,-10 L5,-10 L10,-4 L0,12Z" fill="#38f0a4" opacity=".6" filter="url(#catch-blur)"/>${gem(["#e4fff3", "#8dffd0", "#2fd998", "#0b8f5d"])}</g>
<path d="M112,112 l10,-13" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".9"/>
<g fill="#fff"><path d="M197,104 l3,9 l9,3 l-9,3 l-3,9 l-3,-9 l-9,-3 l9,-3Z"/><path d="M96,176 l2,6 l6,2 l-6,2 l-2,6 l-2,-6 l-6,-2 l6,-2Z" opacity=".85"/></g>
<rect x="62" y="262" width="184" height="30" rx="15" fill="#3a0a18"/>
<rect x="56" y="254" width="184" height="30" rx="15" fill="url(#catch-tray)"/>
<rect x="57.2" y="255.2" width="181.6" height="27.6" rx="13.8" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.6"/>
<path d="M76,260 h96" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".75"/>
<ellipse cx="148" cy="254" rx="62" ry="9" fill="#8dffd0" opacity=".45"/>
<g stroke="#eafff3" stroke-linecap="round" stroke-width="2.4">${repeat(6, (i) => `<path d="M${88 + i * 25},${244 - (i % 2) * 4} l${(i - 2.5) * 3},-${9 + (i % 3) * 4}" opacity="${i % 2 ? 0.9 : 0.55}"/>`)}</g>
${repeat(10, () => `<circle cx="${(70 + rnd() * 160).toFixed(0)}" cy="${(60 + rnd() * 190).toFixed(0)}" r="${(rnd() * 1.8 + 0.6).toFixed(1)}" fill="#d8ffee" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
