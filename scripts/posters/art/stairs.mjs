/** Stairs: glowing note tiles standing on a staircase that climbs to the right, one still hovering as it is dragged into its step. */
export default ({ rnd, repeat }) => {
  const cols = [["#7df9ff", "#0f7f9c"], ["#ffd166", "#c0621a"], ["#b79bff", "#4a28c0"], ["#ff6ad5", "#a8168a"], ["#9af5c0", "#1c9c6a"]];
  const sx = (i) => 30 + i * 48, top = (i) => 262 - i * 34, lift = 3;
  const tile = (i, x, y, hot) => { const c = cols[i], h = 14 + i * 7; return `<g transform="translate(${x} ${y})${hot ? " rotate(-9)" : ""}">
${hot ? `<rect x="-24" y="-64" width="48" height="64" rx="12" fill="#fff" opacity=".7" filter="url(#stairs-blur)"/>` : ""}
<rect x="-19" y="-56" width="42" height="56" rx="9" fill="#06021c" opacity=".5"/>
<rect x="-21" y="-58" width="42" height="56" rx="9" fill="url(#stairs-tile)" stroke="${hot ? "#fff" : c[0]}" stroke-width="${hot ? 2.4 : 1.6}"/>
<path d="M-21,-49 a9,9 0 0 1 9,-9 h24 a9,9 0 0 1 9,9 v2 h-42 Z" fill="${c[0]}"/>
<g fill="${c[0]}">${[-9, 0, 9].map((d, b) => { const bh = b === 1 ? h : h * 0.55; return `<rect x="${d - 2.5}" y="${(-24 - bh / 2).toFixed(1)}" width="5" height="${bh.toFixed(1)}" rx="2.500"/>`; }).join("")}</g>
<path d="M-14,-42 h14" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".6"/></g>`; };
  return `<defs>
<radialGradient id="stairs-sky" cx="62%" cy="34%" r="92%"><stop offset="0" stop-color="#1fb4d8"/><stop offset=".4" stop-color="#1c4fb0"/><stop offset=".78" stop-color="#1a1464"/><stop offset="1" stop-color="#070420"/></radialGradient>
<radialGradient id="stairs-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffb0f0" stop-opacity=".8"/><stop offset=".5" stop-color="#ff6ad5" stop-opacity=".22"/><stop offset="1" stop-color="#ff6ad5" stop-opacity="0"/></radialGradient>
<linearGradient id="stairs-top" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd6f6"/><stop offset="1" stop-color="#ff7ad8"/></linearGradient>
<linearGradient id="stairs-face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e040c0"/><stop offset=".5" stop-color="#7a1c9c"/><stop offset="1" stop-color="#22084c"/></linearGradient>
<linearGradient id="stairs-side" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a1c9c"/><stop offset="1" stop-color="#12052e"/></linearGradient>
<linearGradient id="stairs-tile" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a2a80"/><stop offset="1" stop-color="#120a3a"/></linearGradient>
<filter id="stairs-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="stairs-bg">
<rect width="300" height="400" fill="url(#stairs-sky)"/>
<g stroke="#c9f4ff" stroke-linecap="round">${repeat(18, (i) => `<path d="M${(-40 + i * 22)},400 L${(120 + i * 22)},${(60 - i * 4)}" stroke-width="${(rnd() * 1.6 + 0.4).toFixed(1)}" opacity="${(rnd() * 0.12 + 0.04).toFixed(2)}"/>`)}</g>
${repeat(32, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#e1f6ff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="stairs-mid">
<circle cx="${sx(lift) + 24}" cy="96" r="120" fill="url(#stairs-halo)"/>
${repeat(5, (i) => { const x = sx(i), y = top(i); return `<path d="M${x + 48},${y} l14,-12 v${400 - y} l-14,12 Z" fill="url(#stairs-side)"/>
<path d="M${x},${y} l14,-12 h48 l-14,12 Z" fill="url(#stairs-top)"/>
<rect x="${x}" y="${y}" width="48" height="${400 - y}" fill="url(#stairs-face)"/>
<path d="M${x},${y} h48" stroke="#fff" stroke-width="1.8" opacity=".9"/><path d="M${x + 0.6},${y} v${400 - y}" stroke="#ffb0f0" stroke-width="1.2" opacity=".5"/>`; })}
<g fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" opacity=".8"><path d="M40,214 L232,78" stroke-width="2" stroke-dasharray="2 8"/><path d="M216,76 l18,1 l-5,17" stroke-width="3"/></g>
</g>
<g id="stairs-hero">
${[0, 1, 2, 4].map((i) => tile(i, sx(i) + 30, top(i) - 5, false)).join("")}
<ellipse cx="${sx(lift) + 30}" cy="${top(lift) - 6}" rx="19" ry="5" fill="#22084c" opacity=".55"/>
<path d="M${sx(lift) + 12},${top(lift) - 12} l4,-34 M${sx(lift) + 50},${top(lift) - 14} l-3,-30" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-dasharray="3 6" opacity=".7"/>
${[1, 2].map((k) => `<rect x="${sx(lift) + 6 - k * 13}" y="${top(lift) - 104 - k * 9}" width="42" height="56" rx="9" fill="#ffb0f0" opacity="${0.22 - k * 0.08}" transform="rotate(${-9 - k * 6} ${sx(lift) + 27} ${top(lift) - 76})"/>`).join("")}
${tile(lift, sx(lift) + 28, top(lift) - 48, true)}
<g stroke="#fff" stroke-linecap="round" stroke-width="2.6">${repeat(7, (i) => { const a = Math.PI * (1.1 + i * 0.13), x = sx(lift) + 24, y = top(lift) - 78; return `<path d="M${(x + Math.cos(a) * 42).toFixed(1)},${(y + Math.sin(a) * 46).toFixed(1)} L${(x + Math.cos(a) * (52 + (i % 2) * 8)).toFixed(1)},${(y + Math.sin(a) * (56 + (i % 2) * 8)).toFixed(1)}" opacity="${i % 2 ? 0.9 : 0.55}"/>`; })}</g>
${repeat(10, () => `<circle cx="${(40 + rnd() * 220).toFixed(0)}" cy="${(40 + rnd() * 150).toFixed(0)}" r="${(rnd() * 1.9 + 0.7).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
