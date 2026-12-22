/** Flag Rush: Sweden's flag tearing across the frame at speed, more flags streaking behind it, a timer ring burning down. */
export default ({ rnd, repeat }) => {
  const W = 160, H = 100;
  const se = `<rect width="${W}" height="${H}" fill="#0a6cb0"/><rect x="50" width="20" height="${H}" fill="#fecc02"/><rect y="40" width="${W}" height="20" fill="#fecc02"/>`;
  const mini = {
    de: `<rect width="60" height="13.4" fill="#111"/><rect y="13.3" width="60" height="13.4" fill="#dd0000"/><rect y="26.6" width="60" height="13.4" fill="#ffce00"/>`,
    it: `<rect width="20" height="40" fill="#009246"/><rect x="20" width="20" height="40" fill="#f4f5f0"/><rect x="40" width="20" height="40" fill="#ce2b37"/>`,
    jp: `<rect width="60" height="40" fill="#f7f7f4"/><circle cx="30" cy="20" r="12" fill="#bc002d"/>`,
  };
  const small = (x, y, rot, sc, f, o) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${sc})" opacity="${o}">
${repeat(5, (i) => `<rect x="${-70 - i * 22}" y="${-20 + i * 1.5}" width="70" height="${40 - i * 3}" rx="5" fill="#ffd9b0" opacity="${(0.16 - i * 0.03).toFixed(2)}"/>`)}
<rect x="-27" y="-15" width="60" height="40" rx="5" fill="#12031a" opacity=".5"/>
<g transform="translate(-30 -20)"><g clip-path="url(#flagrush-mclip)">${mini[f]}<rect width="60" height="40" fill="url(#flagrush-sheen)"/></g><rect x=".5" y=".5" width="59" height="39" rx="4.5" fill="none" stroke="#fff" opacity=".5"/></g></g>`;
  const cx = 160, cy = 180, tr = 122;
  const pt = (deg, rad) => `${(150 + Math.cos((deg * Math.PI) / 180) * rad).toFixed(1)},${(182 + Math.sin((deg * Math.PI) / 180) * rad).toFixed(1)}`;
  return `<defs>
<radialGradient id="flagrush-sky" cx="60%" cy="40%" r="90%"><stop offset="0" stop-color="#d8452e"/><stop offset=".4" stop-color="#7a1440"/><stop offset="1" stop-color="#14041f"/></radialGradient>
<radialGradient id="flagrush-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".8"/><stop offset=".5" stop-color="#ff9a4d" stop-opacity=".25"/><stop offset="1" stop-color="#ff9a4d" stop-opacity="0"/></radialGradient>
<linearGradient id="flagrush-sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".38" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>
<linearGradient id="flagrush-trail" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fecc02" stop-opacity="0"/><stop offset="1" stop-color="#fff3c4" stop-opacity=".85"/></linearGradient>
<linearGradient id="flagrush-trailb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3aa8ff" stop-opacity="0"/><stop offset="1" stop-color="#7fd0ff" stop-opacity=".8"/></linearGradient>
<linearGradient id="flagrush-ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6d6"/><stop offset=".5" stop-color="#ffb347"/><stop offset="1" stop-color="#ff5a3c"/></linearGradient>
<linearGradient id="flagrush-edge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbe6"/><stop offset=".5" stop-color="#ffd25a"/><stop offset="1" stop-color="#b3541a"/></linearGradient>
<clipPath id="flagrush-clip"><rect width="${W}" height="${H}" rx="9"/></clipPath>
<clipPath id="flagrush-mclip"><rect width="60" height="40" rx="5"/></clipPath>
<filter id="flagrush-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="11"/></filter>
</defs>
<g id="flagrush-bg">
<rect width="300" height="400" fill="url(#flagrush-sky)"/>
<g stroke="#ffc9a8" stroke-linecap="round" transform="rotate(-10 150 200)">${repeat(20, (i) => `<path d="M${(-60 + rnd() * 260).toFixed(0)},${-10 + i * 22} h${(30 + rnd() * 150).toFixed(0)}" stroke-width="${(rnd() * 2 + 0.5).toFixed(1)}" opacity="${(rnd() * 0.18 + 0.05).toFixed(2)}"/>`)}</g>
${repeat(26, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#ffe6d0" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="flagrush-mid">
<ellipse cx="156" cy="326" rx="112" ry="14" fill="#0a0210" opacity=".55"/>
<circle cx="150" cy="182" r="${tr}" fill="none" stroke="#2b0a2a" stroke-width="9" opacity=".7"/>
<path d="M${pt(-90, tr)} A${tr},${tr} 0 1 1 ${pt(150, tr)}" fill="none" stroke="#ff9a4d" stroke-width="15" opacity=".22" stroke-linecap="round"/>
<path d="M${pt(-90, tr)} A${tr},${tr} 0 1 1 ${pt(150, tr)}" fill="none" stroke="url(#flagrush-ring)" stroke-width="7" stroke-linecap="round"/>
<circle cx="${pt(150, tr).split(",")[0]}" cy="${pt(150, tr).split(",")[1]}" r="6" fill="#fff6d6"/><circle cx="${pt(150, tr).split(",")[0]}" cy="${pt(150, tr).split(",")[1]}" r="13" fill="#ffb347" opacity=".35"/>
<g stroke="#ffe6d0" stroke-linecap="round">${repeat(20, (i) => `<path d="M${pt(i * 18 - 90, tr - 11)} L${pt(i * 18 - 90, tr - (i % 5 ? 15 : 20))}" stroke-width="${i % 5 ? 1 : 2}" opacity="${i % 5 ? 0.3 : 0.6}"/>`)}</g>
${small(72, 96, -10, 0.85, "jp", 0.75)}
${small(250, 262, -10, 0.95, "it", 0.85)}
${small(86, 270, -10, 0.7, "de", 0.7)}
<circle cx="${cx}" cy="${cy}" r="120" fill="url(#flagrush-halo)"/>
</g>
<g id="flagrush-hero">
<g transform="translate(${cx} ${cy}) rotate(-10) skewX(-8)">
${repeat(7, (i) => `<rect x="${-80 - 150 + i * 4}" y="${-48 + i * 13.6}" width="${(150 + rnd() * 30).toFixed(0)}" height="${(rnd() * 5 + 5).toFixed(1)}" rx="3" fill="url(#${i == 3 ? "flagrush-trail" : "flagrush-trailb"})" opacity="${(0.5 + rnd() * 0.4).toFixed(2)}"/>`)}
${repeat(4, (i) => `<rect x="${-80 - 16 - i * 15}" y="${-50 + i * 1.5}" width="${W}" height="${H - i * 3}" rx="9" fill="${i % 2 ? "#fecc02" : "#3aa8ff"}" opacity="${(0.2 - i * 0.045).toFixed(3)}"/>`)}
<rect x="-72" y="-36" width="${W}" height="${H}" rx="9" fill="#12031a" opacity=".55" filter="url(#flagrush-blur)"/>
<rect x="-84" y="-52" width="${W + 8}" height="${H + 12}" rx="12" fill="#5b1c12"/>
<rect x="-84" y="-54" width="${W + 8}" height="${H + 8}" rx="12" fill="url(#flagrush-edge)"/>
<g transform="translate(-80 -50)"><g clip-path="url(#flagrush-clip)">${se}<rect width="${W}" height="${H}" fill="url(#flagrush-sheen)"/><path d="M96,0 L124,0 L84,${H} L56,${H}Z" fill="#fff" opacity=".14"/></g>
<rect x=".8" y=".8" width="${W - 1.6}" height="${H - 1.6}" rx="8.3" fill="none" stroke="#fff" stroke-width="1.4" opacity=".7"/></g>
</g>
<g stroke="#fff6d6" stroke-linecap="round" stroke-width="2.6">${repeat(6, (i) => `<path d="M${(246 + i * 2).toFixed(0)},${118 + i * 19} l${14 + (i % 2) * 9},${-2.5 - (i % 2) * 1.5}" opacity="${i % 2 ? 0.9 : 0.55}"/>`)}</g>
${repeat(12, () => `<circle cx="${(30 + rnd() * 240).toFixed(0)}" cy="${(90 + rnd() * 190).toFixed(0)}" r="${(rnd() * 1.8 + 0.6).toFixed(1)}" fill="#fff3c4" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
