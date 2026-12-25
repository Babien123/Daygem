/** Find the Flag: four red-and-white lookalikes (Indonesia, Poland, Austria, Peru); the right one lifts out, lit green. */
export default ({ rnd, repeat }) => {
  const W = 108, H = 72, RED = "#d4213d", WH = "#f7f5f0";
  const flags = {
    id: `<rect width="${W}" height="${H / 2}" fill="#e0162b"/><rect y="${H / 2}" width="${W}" height="${H / 2}" fill="${WH}"/>`,
    pl: `<rect width="${W}" height="${H / 2}" fill="${WH}"/><rect y="${H / 2}" width="${W}" height="${H / 2}" fill="${RED}"/>`,
    at: `<rect width="${W}" height="${H}" fill="#e3263a"/><rect y="${H / 3}" width="${W}" height="${H / 3}" fill="${WH}"/>`,
    pe: `<rect width="${W}" height="${H}" fill="#d91023"/><rect x="${W / 3}" width="${W / 3}" height="${H}" fill="${WH}"/>`,
  };
  const card = (cx, cy, rot, sc, f, dim) => `<g transform="translate(${cx} ${cy}) rotate(${rot}) scale(${sc}) translate(${-W / 2} ${-H / 2})">
<rect x="5" y="10" width="${W}" height="${H}" rx="9" fill="#01060d" opacity=".5"/>
<rect x="-3" y="-1" width="${W + 6}" height="${H + 10}" rx="11" fill="${dim ? "#0b1b33" : "#0b5a3c"}"/>
<rect x="-3" y="-3" width="${W + 6}" height="${H + 6}" rx="11" fill="${dim ? "url(#findflag-frame)" : "url(#findflag-ok)"}"/>
<g clip-path="url(#findflag-clip)">${flags[f]}<rect width="${W}" height="${H}" fill="url(#findflag-sheen)"/>
<path d="M0,${H} Q${W * 0.3},${H * 0.55} ${W},${H * 0.6} V${H}Z" fill="#000" opacity=".1"/>${dim ? `<rect width="${W}" height="${H}" fill="#06122a" opacity=".16"/>` : ""}</g>
<rect x=".7" y=".7" width="${W - 1.4}" height="${H - 1.4}" rx="6" fill="none" stroke="#fff" stroke-width="1.2" opacity="${dim ? 0.3 : 0.75}"/></g>`;
  const sx = 214, sy = 128;
  return `<defs>
<radialGradient id="findflag-sky" cx="66%" cy="30%" r="95%"><stop offset="0" stop-color="#1c8a8f"/><stop offset=".42" stop-color="#0c3c5e"/><stop offset="1" stop-color="#030a18"/></radialGradient>
<radialGradient id="findflag-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#7dffc0" stop-opacity=".85"/><stop offset=".45" stop-color="#2fe39a" stop-opacity=".28"/><stop offset="1" stop-color="#2fe39a" stop-opacity="0"/></radialGradient>
<linearGradient id="findflag-frame" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9fc4e6"/><stop offset=".4" stop-color="#3d5f8c"/><stop offset="1" stop-color="#14274a"/></linearGradient>
<linearGradient id="findflag-ok" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eafff3"/><stop offset=".4" stop-color="#5df0ab"/><stop offset="1" stop-color="#12a468"/></linearGradient>
<linearGradient id="findflag-sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient>
<linearGradient id="findflag-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9fff0" stop-opacity="0"/><stop offset="1" stop-color="#c9fff0" stop-opacity=".3"/></linearGradient>
<radialGradient id="findflag-badge" cx="35%" cy="28%" r="85%"><stop offset="0" stop-color="#eafff3"/><stop offset=".45" stop-color="#3fe69b"/><stop offset="1" stop-color="#0a8a55"/></radialGradient>
<clipPath id="findflag-clip"><rect width="${W}" height="${H}" rx="6.5"/></clipPath>
<filter id="findflag-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<g id="findflag-bg">
<rect width="300" height="400" fill="url(#findflag-sky)"/>
<path d="M150,-10 L262,-10 L282,170 L146,170Z" fill="url(#findflag-beam)" opacity=".7"/>
<g fill="none" stroke="#a9ecff" stroke-width="1">${repeat(7, (i) => `<circle cx="${sx}" cy="${sy}" r="${78 + i * 40}" opacity="${(0.15 - i * 0.018).toFixed(3)}"/>`)}</g>
<g stroke="#a9ecff" stroke-width="1" opacity=".07">${repeat(9, (i) => `<path d="M${i * 38 - 4},0 V400"/>`)}${repeat(11, (i) => `<path d="M0,${i * 38 + 10} H300"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#dffcff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="findflag-mid">
<ellipse cx="150" cy="322" rx="122" ry="15" fill="#01050c" opacity=".55"/>
${card(88, 140, -6, 0.98, "id", 1)}
${card(90, 238, 4, 1, "at", 1)}
${card(208, 244, -4, 1, "pe", 1)}
<ellipse cx="${sx}" cy="${sy + 8}" rx="78" ry="56" fill="#2fe39a" opacity=".55" filter="url(#findflag-blur)"/>
<circle cx="${sx}" cy="${sy}" r="118" fill="url(#findflag-halo)"/>
</g>
<g id="findflag-hero">
<g fill="none" stroke="#8dffca" stroke-linejoin="round" transform="translate(${sx} ${sy}) rotate(5)"><rect x="-76" y="-54" width="152" height="108" rx="18" stroke-width="2" opacity=".5"/><rect x="-86" y="-64" width="172" height="128" rx="26" stroke-width="1.3" opacity=".25"/></g>
${card(sx, sy, 5, 1.2, "pl", 0)}
<g stroke="#eafff3" stroke-linecap="round" stroke-width="2.6">${repeat(9, (i) => { const a = (-150 + i * 26) * Math.PI / 180, r0 = 86 + (i % 2) * 6, r1 = r0 + 9 + (i % 3) * 5; return `<path d="M${(sx + Math.cos(a) * r0 * 1.05).toFixed(1)},${(sy + Math.sin(a) * r0 * 0.78).toFixed(1)} L${(sx + Math.cos(a) * r1 * 1.05).toFixed(1)},${(sy + Math.sin(a) * r1 * 0.78).toFixed(1)}" opacity="${i % 2 ? 0.9 : 0.5}"/>`; })}</g>
<g transform="translate(${sx + 58} ${sy + 46})"><circle r="27" fill="#2fe39a" opacity=".3"/><circle cx="2" cy="4" r="21" fill="#02140d" opacity=".5"/><circle r="20" fill="url(#findflag-badge)" stroke="#eafff3" stroke-width="2"/>
<path d="M-9,1 L-3,8 L10,-7" fill="none" stroke="#063a25" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M-12,-9 A15,15 0 0 1 2,-15.5" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".8"/></g>
${repeat(7, () => { const a = rnd() * 6.3, x = (sx + Math.cos(a) * (92 + rnd() * 16)).toFixed(0), y = (sy + Math.sin(a) * (66 + rnd() * 14)).toFixed(0), s = (rnd() * 3 + 2).toFixed(1); return `<path d="M${x},${y} m0,-${s} l${s / 4},${s * 0.75} l${s * 0.75},${s / 4} l-${s * 0.75},${s / 4} l-${s / 4},${s * 0.75} l-${s / 4},-${s * 0.75} l-${s * 0.75},-${s / 4} l${s * 0.75},-${s / 4}z" fill="#eafff3" opacity="${(rnd() * 0.5 + 0.4).toFixed(2)}"/>`; })}
</g>`;
};
