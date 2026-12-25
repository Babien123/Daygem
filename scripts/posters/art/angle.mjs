/** Angle: two heavy arms hinged at one corner, the unknown angle glowing between them. */
export default ({ rnd, repeat }) => {
  const ox = 66, oy = 262, rad = Math.PI / 180, a1 = -4, a2 = -68, L1 = 204, L2 = 214;
  const pt = (deg, q) => `${(ox + Math.cos(deg * rad) * q).toFixed(1)},${(oy + Math.sin(deg * rad) * q).toFixed(1)}`;
  const arm = (deg, len, extra = "") => `<g transform="rotate(${deg} ${ox} ${oy})"${extra}><rect x="${ox - 9}" y="${oy - 9}" width="${len + 9}" height="18" rx="9" fill="url(#angle-arm)"/><rect x="${ox}" y="${oy - 6.5}" width="${len - 8}" height="2.4" rx="1.2" fill="#fff" opacity=".85"/><circle cx="${ox + len - 9}" cy="${oy}" r="3.4" fill="#5a2a08" opacity=".7"/></g>`;
  return `<defs>
<radialGradient id="angle-sky" cx="40%" cy="50%" r="95%"><stop offset="0" stop-color="#d9741a"/><stop offset=".42" stop-color="#8a3a0c"/><stop offset="1" stop-color="#1e0a03"/></radialGradient>
<radialGradient id="angle-wedge" gradientUnits="userSpaceOnUse" cx="${ox}" cy="${oy}" r="128"><stop offset="0" stop-color="#fff8d0"/><stop offset=".55" stop-color="#ffd24a" stop-opacity=".85"/><stop offset="1" stop-color="#ffb21e" stop-opacity=".55"/></radialGradient>
<radialGradient id="angle-halo"><stop offset="0" stop-color="#ffe28a" stop-opacity=".7"/><stop offset=".5" stop-color="#ffb43a" stop-opacity=".22"/><stop offset="1" stop-color="#ffb43a" stop-opacity="0"/></radialGradient>
<linearGradient id="angle-arm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#f4e6cf"/><stop offset="1" stop-color="#b98a5a"/></linearGradient>
<radialGradient id="angle-hub" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#fff7e0"/><stop offset=".5" stop-color="#ffb03a"/><stop offset="1" stop-color="#8a3a0a"/></radialGradient>
<filter id="angle-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="angle-bg">
<rect width="300" height="400" fill="url(#angle-sky)"/>
<g fill="none" stroke="#ffd9a0" stroke-width=".8" opacity=".16">${repeat(7, (i) => `<circle cx="${ox}" cy="${oy}" r="${150 + i * 34}"/>`)}</g>
<g stroke="#ffd9a0" stroke-width=".8" opacity=".12">${repeat(24, (i) => `<path d="M${pt(i * 15 + 3, 150)} L${pt(i * 15 + 3, 460)}"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#ffe9c4" opacity="${(rnd() * 0.45 + 0.08).toFixed(2)}"/>`)}
</g>
<g id="angle-mid">
<ellipse cx="160" cy="330" rx="120" ry="13" fill="#100401" opacity=".55"/>
<circle cx="140" cy="196" r="150" fill="url(#angle-halo)"/>
<path d="M${pt(a1, 236)} A236,236 0 0 0 ${pt(a2, 236)}" fill="none" stroke="#ffe2b0" stroke-width="1.2" stroke-dasharray="2 6" opacity=".55"/>
<g stroke="#fff0d0" stroke-linecap="round">${repeat(33, (i) => { const a = 6 - i * 3; const big = i % 5 === 0; return `<path d="M${pt(a, 150)} L${pt(a, big ? 164 : 157)}" stroke-width="${big ? 1.8 : 0.9}" opacity="${big ? 0.7 : 0.4}"/>`; })}</g>
${repeat(5, (i) => arm(a2 - 7 - i * 7, L2, ` opacity="${(0.17 - i * 0.03).toFixed(2)}"`))}
</g>
<g id="angle-hero">
<path d="M${ox},${oy} L${pt(a1, 124)} A124,124 0 0 0 ${pt(a2, 124)} Z" fill="#ffc23a" opacity=".6" filter="url(#angle-blur)"/>
<path d="M${ox},${oy} L${pt(a1, 124)} A124,124 0 0 0 ${pt(a2, 124)} Z" fill="url(#angle-wedge)"/>
<path d="M${pt(a1, 124)} A124,124 0 0 0 ${pt(a2, 124)}" fill="none" stroke="#fffbe8" stroke-width="3" stroke-linecap="round"/>
<path d="M${pt(a1, 132)} A132,132 0 0 0 ${pt(a2, 132)}" fill="none" stroke="#fff" stroke-width="1" opacity=".5"/>
<g transform="translate(5 8)" opacity=".4"><g transform="rotate(${a1} ${ox} ${oy})"><rect x="${ox - 9}" y="${oy - 9}" width="${L1 + 9}" height="18" rx="9" fill="#1a0702"/></g><g transform="rotate(${a2} ${ox} ${oy})"><rect x="${ox - 9}" y="${oy - 9}" width="${L2 + 9}" height="18" rx="9" fill="#1a0702"/></g></g>
${arm(a1, L1)}
${arm(a2, L2)}
<circle cx="${ox}" cy="${oy}" r="17" fill="#3a1404"/><circle cx="${ox}" cy="${oy}" r="14" fill="url(#angle-hub)"/><circle cx="${ox - 4}" cy="${oy - 5}" r="3.6" fill="#fff" opacity=".85"/>
<text x="169" y="212" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="54" fill="#3a1203" opacity=".5">?°</text>
<text x="166" y="208" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="54" fill="#5a1d04">?°</text>
<g stroke="#fff6da" stroke-linecap="round" stroke-width="2">${repeat(6, (i) => { const a = a2 - 14 + i * 5.5; return `<path d="M${pt(a, L2 + 12)} L${pt(a, L2 + 20 + (i % 2) * 8)}" opacity="${i % 2 ? 0.85 : 0.5}"/>`; })}</g>
</g>`;
};
