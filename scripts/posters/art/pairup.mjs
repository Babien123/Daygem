/** Pair Up: a wall of near-identical quilt tiles; the two true twins have lit up gold and a spark jumps between them. */
export default ({ rnd, repeat }) => {
  const T = 78, G = 10, x0 = 150 - (3 * T + 2 * G) / 2, y0 = 22;
  const base = [1, 0, 2, 0, 1, 1, 2, 0, 1];
  const cells = (q, c) => { const u = 16.5, o = -30; return q.map((v, i) => (v === c ? `M${o + (i % 3) * 22},${o + Math.floor(i / 3) * 22}h${u}v${u}h${-u}z` : "")).join(""); };
  const quilt = (q) => ["a", "b", "c"].map((n, c) => `<path d="${cells(q, c)}" fill="url(#pairup-${n})" stroke="url(#pairup-${n})"/>`).join("");
  const pos = (i) => [x0 + (i % 3) * (T + G) + T / 2, y0 + Math.floor(i / 3) * (T + G) + T / 2];
  const A = 1, B = 8;
  const wall = repeat(12, (i) => {
    const [x, y] = pos(i);
    if (i === A || i === B) return `<rect x="${x - 36}" y="${y - 36}" width="72" height="72" rx="13" fill="#03130d" opacity=".8"/>`;
    const q = base.slice(); q[(i * 5 + 2) % 9] = (q[(i * 5 + 2) % 9] + 1 + (i % 2)) % 3; if (i % 3 === 0) q[(i * 2 + 7) % 9] = (q[(i * 2 + 7) % 9] + 1) % 3;
    return `<g transform="translate(${x} ${y})"><rect x="-36" y="-32" width="78" height="78" rx="14" fill="#02100a" opacity=".6"/><rect x="-39" y="-39" width="78" height="78" rx="14" fill="url(#pairup-tile)"/><path d="M-27,-36 h54" stroke="#b9ffd9" stroke-width="1.3" stroke-linecap="round" opacity=".4"/>${quilt(q)}</g>`;
  });
  const twin = (i, rot, dy) => { const [x, y] = pos(i); return `<g transform="translate(${x} ${y + dy}) rotate(${rot}) scale(1.2)"><rect x="-36" y="-28" width="82" height="82" rx="14" fill="#010a06" opacity=".6" filter="url(#pairup-blur)"/><rect x="-42" y="-42" width="84" height="84" rx="16" fill="url(#pairup-gold)"/><rect x="-38" y="-38" width="76" height="76" rx="12.5" fill="#123a35"/>${quilt(base)}<path d="M-30,-40.5 h58" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".9"/></g>`; };
  const [ax, ay] = pos(A), [bx, by] = pos(B);
  const bolt = `M${ax + 30},${ay + 44} L${ax + 52},${ay + 62} L${ax + 40},${ay + 72} L${bx - 22},${by - 78} L${bx - 34},${by - 66} L${bx - 12},${by - 50}`;
  return `<defs>
<radialGradient id="pairup-sky" cx="52%" cy="42%" r="90%"><stop offset="0" stop-color="#1f9c63"/><stop offset=".45" stop-color="#0d5238"/><stop offset="1" stop-color="#03170f"/></radialGradient>
<linearGradient id="pairup-tile" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1e5a4d"/><stop offset="1" stop-color="#0b2b27"/></linearGradient>
<linearGradient id="pairup-a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0a0"/><stop offset="1" stop-color="#ffb52e"/></linearGradient>
<linearGradient id="pairup-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9d8c"/><stop offset="1" stop-color="#ee3f55"/></linearGradient>
<linearGradient id="pairup-c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b4ecff"/><stop offset="1" stop-color="#2f9cf0"/></linearGradient>
<linearGradient id="pairup-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbe0"/><stop offset=".4" stop-color="#ffd558"/><stop offset="1" stop-color="#c47a12"/></linearGradient>
<radialGradient id="pairup-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe89a" stop-opacity=".75"/><stop offset=".5" stop-color="#ffd558" stop-opacity=".25"/><stop offset="1" stop-color="#ffd558" stop-opacity="0"/></radialGradient>
<filter id="pairup-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<g id="pairup-bg">
<rect width="300" height="400" fill="url(#pairup-sky)"/>
${repeat(24, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#dfffee" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="pairup-mid">
<g stroke-width="3" stroke-linejoin="round">${wall}</g>
<rect width="300" height="400" fill="#052418" opacity=".45"/>
<circle cx="${ax}" cy="${ay}" r="92" fill="url(#pairup-halo)"/><circle cx="${bx}" cy="${by}" r="92" fill="url(#pairup-halo)"/>
</g>
<g id="pairup-hero" stroke-width="3" stroke-linejoin="round">
<path d="${bolt}" fill="none" stroke="#ffd558" stroke-width="14" stroke-linecap="round" opacity=".3" filter="url(#pairup-blur)"/>
<path d="${bolt}" fill="none" stroke="#ffe89a" stroke-width="6" stroke-linecap="round"/>
<path d="${bolt}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>
${twin(A, -7, -4)}${twin(B, 6, -6)}
<g fill="#fff6d6" stroke="none">${repeat(9, () => { const t = rnd(), x = ax + 40 + (bx - ax - 60) * t + (rnd() - 0.5) * 50, y = ay + 60 + (by - ay - 120) * t + (rnd() - 0.5) * 40; return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(rnd() * 2 + 0.8).toFixed(1)}" opacity="${(rnd() * 0.5 + 0.45).toFixed(2)}"/>`; })}</g>
</g>`;
};
