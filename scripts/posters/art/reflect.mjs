/** Reflect: a gold shape on one side of a blazing mirror line, its neon reflection being painted square by square on the other. */
export default ({ rnd, repeat }) => {
  const S = 36, X = 42, Y = 74;
  const shape = [[1, 0], [2, 0], [2, 1], [0, 2], [1, 2], [2, 2], [2, 3], [1, 4], [2, 4], [1, 5]];
  const mir = shape.map(([x, y]) => [5 - x, y]), done = mir.slice(0, 7), todo = mir.slice(8), now = mir[7];
  const sq = (cells, o = 0, pad = 2, rx = 6) => cells.map(([x, y]) => `<rect x="${X + x * S + pad}" y="${Y + y * S + pad + o}" width="${S - pad * 2}" height="${S - pad * 2}" rx="${rx}"/>`).join("");
  const all = []; for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) all.push([x, y]);
  const tiles = (cells, k, side) => `<g fill="${side}">${sq(cells, 6)}</g><g fill="url(#reflect-${k})">${sq(cells)}</g><g fill="none" stroke="#fff" stroke-width="1.3" opacity=".6">${sq(cells, 0, 5, 4)}</g>`;
  const mx = X + 3 * S, nx = X + now[0] * S + S / 2, ny = Y + now[1] * S + S / 2;
  return `<defs>
<radialGradient id="reflect-sky" cx="50%" cy="42%" r="85%"><stop offset="0" stop-color="#6a2ab8"/><stop offset=".45" stop-color="#2c0f66"/><stop offset="1" stop-color="#0a031c"/></radialGradient>
<radialGradient id="reflect-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#bff6ff" stop-opacity=".65"/><stop offset=".5" stop-color="#58d9ff" stop-opacity=".15"/><stop offset="1" stop-color="#58d9ff" stop-opacity="0"/></radialGradient>
<linearGradient id="reflect-a" gradientUnits="userSpaceOnUse" x1="${X}" y1="${Y}" x2="${X + 3 * S}" y2="${Y + 6 * S}"><stop offset="0" stop-color="#fff6c9"/><stop offset=".5" stop-color="#ffc24a"/><stop offset="1" stop-color="#f0762a"/></linearGradient>
<linearGradient id="reflect-b" gradientUnits="userSpaceOnUse" x1="${X + 6 * S}" y1="${Y}" x2="${X + 3 * S}" y2="${Y + 6 * S}"><stop offset="0" stop-color="#e0fdff"/><stop offset=".5" stop-color="#4fe6ff"/><stop offset="1" stop-color="#2a7ff0"/></linearGradient>
<linearGradient id="reflect-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".12" stop-color="#fff"/><stop offset=".85" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="reflect-glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8ff0ff" stop-opacity="0"/><stop offset=".5" stop-color="#bff6ff" stop-opacity=".55"/><stop offset="1" stop-color="#8ff0ff" stop-opacity="0"/></linearGradient>
<filter id="reflect-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="reflect-bg">
<rect width="300" height="400" fill="url(#reflect-sky)"/>
<g stroke="#c9a8ff" stroke-width=".8" opacity=".12">${repeat(10, (i) => `<path d="M150,182 L${-80 + i * 52},-10 M150,182 L${-80 + i * 52},410"/>`)}</g>
<g fill="none" stroke="#d6bfff" opacity=".12"><circle cx="150" cy="182" r="140"/><circle cx="150" cy="182" r="184" stroke-dasharray="2 7"/></g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#eadcff" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="reflect-mid" transform="rotate(5 150 182)">
<rect x="${X - 6}" y="${Y - 6}" width="${6 * S + 12}" height="${6 * S + 12}" rx="14" fill="#05010f" opacity=".7" filter="url(#reflect-blur)" transform="translate(8 18)"/>
<rect x="${X - 8}" y="${Y - 8}" width="${6 * S + 16}" height="${6 * S + 16}" rx="14" fill="#1a0a44" stroke="#b79cff" stroke-width="1.2" opacity=".9"/>
<g fill="#0d0428" stroke="#4a2f9a" stroke-width="1">${sq(all)}</g>
<ellipse cx="${mx}" cy="182" rx="74" ry="150" fill="url(#reflect-halo)"/>
<g fill="none" stroke="#7df0ff" stroke-width="1.4" stroke-dasharray="3 4" opacity=".8">${sq(todo, 0, 4, 5)}</g>
</g>
<g id="reflect-hero" transform="rotate(5 150 182)">
${tiles(shape, "a", "#8a3a10")}
${tiles(done, "b", "#12338f")}
<circle cx="${nx}" cy="${ny}" r="34" fill="#8ff6ff" opacity=".22"/><circle cx="${nx}" cy="${ny}" r="27" fill="none" stroke="#eaffff" stroke-width="1.6" opacity=".8"/>
<g fill="#fff">${sq([now], 0, 3)}</g><g fill="#8ff6ff" opacity=".5">${sq([now], 0, -3, 9)}</g>
<g stroke="#eaffff" stroke-width="2.2" stroke-linecap="round">${repeat(8, (i) => { const t = (i * Math.PI) / 4 + 0.4; return `<path d="M${(nx + Math.cos(t) * 31).toFixed(1)},${(ny + Math.sin(t) * 31).toFixed(1)} L${(nx + Math.cos(t) * (38 + (i % 2) * 6)).toFixed(1)},${(ny + Math.sin(t) * (38 + (i % 2) * 6)).toFixed(1)}"/>`; })}</g>
<rect x="${mx - 22}" y="${Y - 34}" width="44" height="${6 * S + 68}" fill="url(#reflect-glass)" opacity=".5"/>
<rect x="${mx - 5}" y="${Y - 40}" width="10" height="${6 * S + 80}" rx="5" fill="#8ff0ff" opacity=".45"/>
<rect x="${mx - 1.6}" y="${Y - 44}" width="3.2" height="${6 * S + 88}" rx="1.6" fill="url(#reflect-beam)"/>
<g transform="translate(${mx} ${Y - 24})"><circle r="20" fill="#bff6ff" opacity=".25"/><path d="M0,-17 L3,-3 L17,0 L3,3 L0,17 L-3,3 L-17,0 L-3,-3Z" fill="#fff"/></g>
<g stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8">${shape.slice(0, 7).map(([x, y]) => `<path d="M${X + x * S + S + 3},${Y + y * S + S / 2} H${X + (5 - x) * S - 3}" stroke-dasharray="1 5" opacity="${x === 2 ? 0.9 : 0.4}"/>`).join("")}</g>
${repeat(9, () => `<circle cx="${(30 + rnd() * 240).toFixed(0)}" cy="${(40 + rnd() * 250).toFixed(0)}" r="${(rnd() * 1.7 + 0.6).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.5 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
