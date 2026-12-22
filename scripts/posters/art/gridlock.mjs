/** Gridlock: a jammed lot of chunky blocks, the glowing gem block sliding out through the exit. */
export default ({ rnd, repeat }) => {
  const U = 37, X0 = 33, Y0 = 50;
  const blocks = [[0, 0, 2, 1, "#5fd0c8", "#1c6f78"], [2, 0, 1, 2, "#6f9bff", "#2a3f9c"], [4, 0, 1, 2, "#f4e6c8", "#9c7c5a"], [0, 1, 1, 3, "#b48cff", "#4f2f9c"], [1, 3, 1, 2, "#5fd0c8", "#1c6f78"], [2, 3, 3, 1, "#6f9bff", "#2a3f9c"], [5, 3, 1, 3, "#b48cff", "#4f2f9c"], [2, 4, 2, 1, "#f4e6c8", "#9c7c5a"], [0, 5, 3, 1, "#ff7fa8", "#9c2a5a"], [3, 5, 2, 1, "#5fd0c8", "#1c6f78"]];
  const blk = ([c, r, w, h, top, side], gem) => { const x = (X0 + c * U + 2).toFixed(1), y = Y0 + r * U + 2, W = w * U - 4, H = h * U - 4, cx = X0 + c * U + (w * U) / 2, cy = y + H / 2 - 2;
    return `<rect x="${x}" y="${y + 4}" width="${W}" height="${H}" rx="8" fill="${side}" stroke="#12040a" stroke-opacity=".5" stroke-width="3"/><rect x="${x}" y="${y - 3}" width="${W}" height="${H}" rx="8" fill="${top}"/><rect x="${x}" y="${y - 3}" width="${W}" height="${H}" rx="8" fill="url(#gridlock-lite)"/><rect x="${(+x + 1).toFixed(1)}" y="${y - 2}" width="${W - 2}" height="${H - 2}" rx="7" fill="none" stroke="#fff" stroke-opacity="${gem ? 0.95 : 0.5}" stroke-width="1.4"/>` +
      (gem ? "" : `<g stroke="${side}" stroke-width="2.4" stroke-linecap="round" opacity=".6">${w > h ? `<path d="M${cx - 6},${cy - 6} v12 M${cx},${cy - 6} v12 M${cx + 6},${cy - 6} v12"/>` : `<path d="M${cx - 6},${cy - 6} h12 M${cx - 6},${cy} h12 M${cx - 6},${cy + 6} h12"/>`}</g>`); };
  const gx = X0 + 4.25 * U + U, gy = Y0 + 2 * U + U / 2 - 3;
  return `<defs>
<radialGradient id="gridlock-sky" cx="62%" cy="40%" r="95%"><stop offset="0" stop-color="#e0662a"/><stop offset=".45" stop-color="#7a2410"/><stop offset="1" stop-color="#190506"/></radialGradient>
<linearGradient id="gridlock-lite" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#1a0410" stop-opacity=".35"/></linearGradient>
<linearGradient id="gridlock-lot" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a1c22"/><stop offset="1" stop-color="#12060c"/></linearGradient>
<linearGradient id="gridlock-gem" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f1fff8"/><stop offset=".4" stop-color="#58ffc0"/><stop offset="1" stop-color="#0fae8a"/></linearGradient>
<linearGradient id="gridlock-trail" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#58ffc0" stop-opacity="0"/><stop offset="1" stop-color="#b9ffe2" stop-opacity=".75"/></linearGradient>
<radialGradient id="gridlock-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#d9fff0" stop-opacity=".9"/><stop offset=".4" stop-color="#3dffb0" stop-opacity=".4"/><stop offset="1" stop-color="#3dffb0" stop-opacity="0"/></radialGradient>
<filter id="gridlock-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="11"/></filter>
</defs>
<g id="gridlock-bg">
<rect width="300" height="400" fill="url(#gridlock-sky)"/>
<g stroke="#ffd0a8" stroke-linecap="round" opacity=".16">${repeat(18, (i) => `<path d="M${(rnd() * 240).toFixed(0)},${10 + i * 22} h${(30 + rnd() * 110).toFixed(0)}" stroke-width="${(rnd() * 1.8 + 0.6).toFixed(1)}"/>`)}</g>
${repeat(28, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#ffe9d0" opacity="${(rnd() * 0.45 + 0.08).toFixed(2)}"/>`)}
</g>
<g id="gridlock-mid" transform="rotate(-6 150 170)">
<rect x="${X0 - 8}" y="${Y0 + 6}" width="${6 * U + 22}" height="${6 * U + 22}" rx="22" fill="#0a0204" opacity=".7" filter="url(#gridlock-blur)"/>
<rect x="${X0 - 11}" y="${Y0 - 5}" width="${6 * U + 22}" height="${6 * U + 22}" rx="20" fill="#0a0306"/>
<rect x="${X0 - 11}" y="${Y0 - 11}" width="${6 * U + 22}" height="${6 * U + 22}" rx="20" fill="url(#gridlock-lot)" stroke="#c98a70" stroke-width="1.4"/>
<path d="M${X0 - 10},${Y0 + 16} v-7 a19,19 0 0 1 19,-19 h${6 * U - 30}" fill="none" stroke="#ffe3d0" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
<g fill="#fff" opacity=".12">${repeat(25, (k) => `<circle cx="${X0 + (1 + (k % 5)) * U}" cy="${Y0 + (1 + ((k / 5) | 0)) * U}" r="1.6"/>`)}</g>
<rect x="${X0 + 6 * U - 2}" y="${Y0 + 2 * U - 2}" width="60" height="${U + 4}" fill="#3dffb0" opacity=".35" filter="url(#gridlock-blur)"/>
<rect x="${X0 + 6 * U - 2}" y="${Y0 + 2 * U + 1}" width="15" height="${U - 2}" fill="#07140f"/>
<rect x="${X0 + 40}" y="${Y0 + 2 * U + 3}" width="${3.3 * U}" height="${U - 12}" rx="8" fill="url(#gridlock-trail)"/>
<g stroke="#eafff6" stroke-linecap="round" opacity=".8">${repeat(4, (i) => `<path d="M${X0 + 50 + i * 22},${Y0 + 2 * U + 8 + i * 6} h${60 - i * 8}" stroke-width="${i % 2 ? 1.2 : 2}"/>`)}</g>
</g>
<g id="gridlock-hero" transform="rotate(-6 150 170)">
${blocks.slice(0, 4).map((b) => blk(b)).join("")}
<ellipse cx="${gx.toFixed(1)}" cy="${gy}" rx="74" ry="52" fill="url(#gridlock-halo)"/>
${blk([4.25, 2, 2, 1, "url(#gridlock-gem)", "#0a6a5a"], true)}
<path d="M${(gx - 11).toFixed(1)},${gy - 9} h22 l8,9 l-19,19 l-19,-19Z" fill="#fff" opacity=".95"/><path d="M${(gx - 19).toFixed(1)},${gy} h38 M${(gx - 11).toFixed(1)},${gy - 9} l11,28 l11,-28 M${(gx - 4).toFixed(1)},${gy - 9} l-4,9 M${(gx + 4).toFixed(1)},${gy - 9} l4,9" fill="none" stroke="#0fae8a" stroke-width="1.3" stroke-linejoin="round"/>
${blocks.slice(4).map((b) => blk(b)).join("")}
<g fill="none" stroke="#d9fff0" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${repeat(2, (i) => `<path d="M${X0 + 6 * U + 22 + i * 11},${gy - 9} l9,10 l-9,10" opacity="${1 - i * 0.45}"/>`)}</g>
${repeat(12, () => `<circle cx="${(170 + rnd() * 110).toFixed(0)}" cy="${(90 + rnd() * 80).toFixed(0)}" r="${(rnd() * 1.7 + 0.6).toFixed(1)}" fill="#e6fff4" opacity="${(rnd() * 0.6 + 0.35).toFixed(2)}"/>`)}
</g>`;
};
