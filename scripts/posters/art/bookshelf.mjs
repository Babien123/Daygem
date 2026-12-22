/** Bookshelf: two lamp-lit shelves of spines, and one glowing volume sliding home into the gap. */
export default ({ rnd, repeat }) => {
  const cols = ["#b23a48", "#2f6f9a", "#3f8a5a", "#8a5ab0", "#c9792c", "#2d8a8a", "#a8324e", "#4a58b8", "#6a8a2c"];
  const book = (x, base, w, h, c, lean = 0) => `<g${lean ? ` transform="rotate(${lean} ${x + w} ${base})"` : ""}><rect x="${x}" y="${base - h}" width="${w}" height="${h}" rx="2" fill="${c}"/><rect x="${x}" y="${base - h}" width="${(w * 0.3).toFixed(1)}" height="${h}" fill="#fff" opacity=".24"/><rect x="${(x + w * 0.72).toFixed(1)}" y="${base - h}" width="${(w * 0.28).toFixed(1)}" height="${h}" fill="#1a0508" opacity=".34"/><path d="M${x},${base - h + 10}h${w}m${-w},5h${w}M${x},${base - 12}h${w}" stroke="#ffdf9a" stroke-width="1.6" opacity=".8"/></g>`;
  const row = (base, x0, gapAt, n) => { let x = x0, out = ""; for (let i = 0; i < n; i++) { const w = 15 + Math.floor(rnd() * 9), h = 70 + Math.floor(rnd() * 30); if (i === gapAt) x += 34; out += book(x, base, w, h, cols[Math.floor(rnd() * cols.length)]); x += w + 1; if (x > 236) break; } return [out, x]; };
  const [top] = row(166, 42, 4, 12), [bot, bx] = row(288, 42, -1, 9);
  const plank = (y) => `<rect x="24" y="${y}" width="252" height="13" rx="2" fill="url(#bookshelf-wood)"/><rect x="24" y="${y}" width="252" height="2" fill="#ffe2a8" opacity=".75"/><rect x="24" y="${y + 13}" width="252" height="9" fill="#120403" opacity=".55"/>`;
  return `<defs>
<radialGradient id="bookshelf-sky" cx="56%" cy="26%" r="95%"><stop offset="0" stop-color="#a34a2a"/><stop offset=".4" stop-color="#5a1f1c"/><stop offset="1" stop-color="#140608"/></radialGradient>
<linearGradient id="bookshelf-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d89a52"/><stop offset="1" stop-color="#7a4318"/></linearGradient>
<linearGradient id="bookshelf-post" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c88a48"/><stop offset="1" stop-color="#5a2e10"/></linearGradient>
<linearGradient id="bookshelf-back" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1512"/><stop offset="1" stop-color="#1c0808"/></linearGradient>
<linearGradient id="bookshelf-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff8cc"/><stop offset=".45" stop-color="#ffd04a"/><stop offset="1" stop-color="#e08a1a"/></linearGradient>
<radialGradient id="bookshelf-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe29a" stop-opacity=".85"/><stop offset=".5" stop-color="#ffb04a" stop-opacity=".25"/><stop offset="1" stop-color="#ffb04a" stop-opacity="0"/></radialGradient>
<linearGradient id="bookshelf-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9b8" stop-opacity=".5"/><stop offset="1" stop-color="#ffe9b8" stop-opacity="0"/></linearGradient>
<filter id="bookshelf-blur" x="-80%" y="-40%" width="260%" height="180%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="bookshelf-bg">
<rect width="300" height="400" fill="url(#bookshelf-sky)"/>
<rect x="24" y="48" width="252" height="352" fill="url(#bookshelf-back)"/>
<g stroke="#ffcf9a" stroke-width=".7" opacity=".1">${repeat(8, (i) => `<path d="M${40 + i * 32},48 V400"/>`)}</g>
<path d="M110,0 L220,0 L262,180 L92,180Z" fill="url(#bookshelf-beam)" opacity=".7"/>
${repeat(24, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#ffe9c0" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="bookshelf-mid">
<circle cx="168" cy="108" r="120" fill="url(#bookshelf-halo)" opacity=".8"/>
${top}${bot}
${book(bx + 3, 288, 18, 78, "#c9792c", -16)}
<rect x="129" y="80" width="30" height="86" fill="#ffd04a" opacity=".14"/>
<path d="M130,166 V84 M158,166 V84" stroke="#ffe29a" stroke-width="1.2" stroke-dasharray="4 5" opacity=".7"/>
${plank(166)}${plank(288)}
<rect x="14" y="40" width="14" height="360" fill="url(#bookshelf-post)"/><rect x="272" y="40" width="14" height="360" fill="url(#bookshelf-post)"/>
<rect x="14" y="36" width="272" height="13" rx="2" fill="url(#bookshelf-wood)"/><rect x="14" y="36" width="272" height="2" fill="#ffe2a8" opacity=".8"/>
<rect x="15" y="40" width="2" height="360" fill="#ffe2a8" opacity=".5"/>
</g>
<g id="bookshelf-hero">
${repeat(5, (i) => `<rect x="${(160 + i * 9).toFixed(0)}" y="${(34 - i * 9).toFixed(0)}" width="30" height="96" rx="3" fill="#ffd04a" opacity="${(0.2 - i * 0.036).toFixed(3)}" transform="rotate(15 170 90)"/>`)}
<g transform="translate(154 88) rotate(15)">
<rect x="-17" y="-52" width="34" height="104" rx="3" fill="#ffb020" opacity=".85" filter="url(#bookshelf-blur)"/>
<rect x="-15" y="-48" width="30" height="100" rx="3" fill="#2a0c06" opacity=".5" transform="translate(5 7)"/>
<rect x="-15" y="-50" width="30" height="100" rx="3" fill="url(#bookshelf-gold)" stroke="#fffbe0" stroke-width="1.6"/>
<rect x="6" y="-50" width="9" height="100" rx="3" fill="#8a4a0a" opacity=".4"/>
<path d="M-15,-36 h30 M-15,-30 h30 M-15,34 h30 M-15,40 h30" stroke="#8a4a0a" stroke-width="2" opacity=".7"/>
<rect x="-8" y="-18" width="16" height="36" rx="2" fill="#8a4a0a" opacity=".5"/>
<path d="M-11.500,-44 V44" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".85"/>
</g>
<g stroke="#fff3c9" stroke-linecap="round" stroke-width="2.4"><path d="M196,52 l11,-8 M203,70 l14,-2 M184,40 l4,-12 M112,62 l-12,-6 M108,82 l-13,2"/></g>
${repeat(12, () => `<circle cx="${(110 + rnd() * 110).toFixed(0)}" cy="${(24 + rnd() * 130).toFixed(0)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#fff3c0" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
