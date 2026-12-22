/** Headcount: a packed crowd under a sweeping spotlight, a few heads lit up mid-count, and the guess "27?" above. */
export default ({ rnd, repeat }) => {
  const f = (v) => v.toFixed(1);
  const hot = { "2-2": 1, "3-1": 1, "3-3": 1, "1-4": 1, "0-1": 1 };
  const grad = (k, c) => `<linearGradient id="headcount-${k}" x1=".1" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".45" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient>`;
  const rows = [7, 6, 6, 5, 5, 4], lit = [];
  const crowd = rows.map((n, r) => { const s = 0.7 + r * 0.11, y = 140 + r * 40 + r * r * 2, step = 300 / (n - 0.55); return repeat(n, (c) => { const x = (r % 2 ? 0.22 : -0.22) * step + c * step + (rnd() - 0.5) * 6, yy = y + (rnd() - 0.5) * 5, h = hot[`${r}-${c}`]; if (h) lit.push([x, yy, s]); return `<use href="#headcount-p" transform="translate(${f(x)} ${f(yy)}) scale(${s.toFixed(2)})" fill="url(#headcount-${h ? "h" : "t" + ((r * 2 + c) % 3)})"/>`; }) + (r < 4 ? `<rect y="${f(y - 30 * s)}" width="300" height="300" fill="url(#headcount-haze)"/>` : ""); }).join("\n");
  const lights = () => lit.map(([x, y, s]) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(44 * s)}" fill="url(#headcount-halo)"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(15 * s)}" fill="url(#headcount-h)"/><circle cx="${f(x - 5 * s)}" cy="${f(y - 6 * s)}" r="${f(3.4 * s)}" fill="#fff"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(21 * s)}" fill="none" stroke="#fff6d0" stroke-width="1.8"/>`).join("");
  return `<defs>
<radialGradient id="headcount-sky" cx="34%" cy="8%" r="110%"><stop offset="0" stop-color="#ff8f6e"/><stop offset=".35" stop-color="#b93a4c"/><stop offset=".75" stop-color="#4f1028"/><stop offset="1" stop-color="#1c0612"/></radialGradient>
<linearGradient id="headcount-beam" gradientUnits="userSpaceOnUse" x1="70" y1="0" x2="190" y2="300"><stop offset="0" stop-color="#fff1c8" stop-opacity=".55"/><stop offset="1" stop-color="#fff1c8" stop-opacity="0"/></linearGradient>
<radialGradient id="headcount-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff3c4" stop-opacity=".85"/><stop offset=".5" stop-color="#ffcf7a" stop-opacity=".3"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>
${grad("t0", ["#ffc2ae", "#f0705f", "#9c2f44"])}${grad("t1", ["#ffa9ac", "#d94a66", "#7a1f3e"])}${grad("t2", ["#f79a88", "#b83a58", "#5c1634"])}${grad("h", ["#fffdf0", "#ffe2a0", "#e39a48"])}
<linearGradient id="headcount-haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a0b1e" stop-opacity="0"/><stop offset=".12" stop-color="#3a0b1e" stop-opacity=".17"/><stop offset="1" stop-color="#3a0b1e" stop-opacity=".17"/></linearGradient>
<linearGradient id="headcount-pill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a1a38"/><stop offset="1" stop-color="#1e0716"/></linearGradient>
<linearGradient id="headcount-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbe0"/><stop offset="1" stop-color="#ffc25a"/></linearGradient>
<g id="headcount-p"><path d="M-29,82 V52 a29,31 0 0 1 58,0 V82Z" fill="#240714" opacity=".6"/><circle cy="1" r="17.5" fill="#240714" opacity=".6"/><path d="M-26,82 V50 a26,28 0 0 1 52,0 V82Z"/><circle r="15"/><path d="M-10,-4 a11,11 0 0 1 8,-7" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".6"/><path d="M-21,40 a22,23 0 0 1 12,-13" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".35"/></g>
<filter id="headcount-blur" x="-40%" y="-80%" width="180%" height="260%"><feGaussianBlur stdDeviation="6"/></filter>
</defs>
<g id="headcount-bg">
<rect width="300" height="400" fill="url(#headcount-sky)"/>
<circle cx="96" cy="14" r="120" fill="#ffd9a8" opacity=".16"/>
<g fill="#ffe2c0">${repeat(22, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 120).toFixed(0)}" r="${(rnd() * 2.6 + 0.5).toFixed(1)}" opacity="${(rnd() * 0.3 + 0.08).toFixed(2)}"/>`)}</g>
<path d="M60,-10 L-40,330 H130Z M96,-10 L110,330 H330Z" fill="url(#headcount-beam)" opacity=".5"/>
</g>
<g id="headcount-mid">
${crowd}
</g>
<g id="headcount-hero">
<path d="M78,-10 L96,300 H250Z" fill="url(#headcount-beam)" opacity=".3"/>
${lights()}
<rect x="84" y="40" width="140" height="62" rx="31" fill="#1c0612" opacity=".6" filter="url(#headcount-blur)"/>
<path d="M134,84 l12,20 14,-20Z" fill="#1e0716"/>
<rect x="80" y="26" width="140" height="62" rx="31" fill="url(#headcount-pill)" stroke="#ffd9a0" stroke-width="2.2"/>
<path d="M104,34 h78" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".28"/>
<text x="151.500" y="73" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="40" letter-spacing="-1" fill="#12040c" opacity=".6">27?</text>
<text x="150" y="71" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="40" letter-spacing="-1" fill="url(#headcount-gold)">27?</text>
<g stroke="#ffe9b8" stroke-width="2.4" stroke-linecap="round" opacity=".85"><path d="M66,40 l-12,-7 M62,58 h-14 M234,40 l12,-7 M238,58 h14"/></g>
${repeat(10, () => `<circle cx="${(30 + rnd() * 240).toFixed(0)}" cy="${(100 + rnd() * 190).toFixed(0)}" r="${(rnd() * 1.5 + 0.6).toFixed(1)}" fill="#fff3c4" opacity="${(rnd() * 0.5 + 0.35).toFixed(2)}"/>`)}
</g>`.replace(/(\.\d)00\b/g, "$1");
};
