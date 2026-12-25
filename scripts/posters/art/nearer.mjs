/** Nearer: one city on a dusk globe, two routes arcing away from it; the short one burns green, the long one fades. */
export default ({ rnd, repeat }) => {
  const O = [156, 268], N = [66, 206], F = [240, 132];
  const arc = (a, b, lift) => `M${a[0]},${a[1]} Q${(a[0] + b[0]) / 2},${(a[1] + b[1]) / 2 - lift} ${b[0]},${b[1]}`;
  const pin = (x, y, s, g, ring) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse rx="9" ry="3.6" fill="#0a0318" opacity=".6"/><ellipse rx="17" ry="6.5" fill="none" stroke="${ring}" stroke-width="1.6" opacity=".8"/><ellipse rx="27" ry="10" fill="none" stroke="${ring}" stroke-width="1" opacity=".4"/>
<path d="M0,0 C-4,-12 -14,-17 -14,-29 A14,14 0 1 1 14,-29 C14,-17 4,-12 0,0Z" fill="#0a0318" opacity=".4" transform="translate(3 3)"/>
<path d="M0,0 C-4,-12 -14,-17 -14,-29 A14,14 0 1 1 14,-29 C14,-17 4,-12 0,0Z" fill="url(#${g})" stroke="#fff" stroke-width="1.1"/><circle cy="-29" r="5.5" fill="#1a0a3a"/><path d="M-9,-35 A11,11 0 0 1 0,-40.5" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".9"/></g>`;
  return `<defs>
<radialGradient id="nearer-sky" cx="50%" cy="30%" r="90%"><stop offset="0" stop-color="#7a2a8a"/><stop offset=".45" stop-color="#2e145e"/><stop offset="1" stop-color="#08041c"/></radialGradient>
<radialGradient id="nearer-globe" cx="38%" cy="2%" r="70%"><stop offset="0" stop-color="#6a4ad0"/><stop offset=".4" stop-color="#2f1f86"/><stop offset="1" stop-color="#0c0830"/></radialGradient>
<radialGradient id="nearer-dawn" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffb37a" stop-opacity=".75"/><stop offset=".5" stop-color="#ff5f9a" stop-opacity=".25"/><stop offset="1" stop-color="#ff5f9a" stop-opacity="0"/></radialGradient>
<linearGradient id="nearer-me" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#bfe0ff"/><stop offset="1" stop-color="#4f7fe0"/></linearGradient>
<linearGradient id="nearer-near" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f1ffe0"/><stop offset=".5" stop-color="#5df0a0"/><stop offset="1" stop-color="#0f9a66"/></linearGradient>
<linearGradient id="nearer-far" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe0d0"/><stop offset=".5" stop-color="#ff7a6a"/><stop offset="1" stop-color="#b3243f"/></linearGradient>
<radialGradient id="nearer-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#7dffb8" stop-opacity=".75"/><stop offset=".5" stop-color="#2fe39a" stop-opacity=".22"/><stop offset="1" stop-color="#2fe39a" stop-opacity="0"/></radialGradient>
<clipPath id="nearer-clip"><circle cx="150" cy="490" r="380"/></clipPath>
<filter id="nearer-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<g id="nearer-bg">
<rect width="300" height="400" fill="url(#nearer-sky)"/>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 150).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#ffe9f6" opacity="${(rnd() * 0.6 + 0.15).toFixed(2)}"/>`)}
<ellipse cx="150" cy="118" rx="210" ry="56" fill="url(#nearer-dawn)"/>
</g>
<g id="nearer-mid">
<g fill="none" stroke="#ffb3d0"><circle cx="150" cy="490" r="388" stroke-width="14" opacity=".1"/><circle cx="150" cy="490" r="383" stroke-width="5" opacity=".25"/></g>
<circle cx="150" cy="490" r="380" fill="url(#nearer-globe)"/>
<path d="M-40,160 A380,380 0 0 1 340,160" fill="none" stroke="#ffe0ec" stroke-width="1.8" opacity=".9" transform="translate(0 -1.5)"/>
<g clip-path="url(#nearer-clip)" fill="none">
<g stroke="#c9b8ff" stroke-width="1" opacity=".16">${repeat(6, (i) => `<ellipse cx="150" cy="490" rx="380" ry="${350 - i * 44}"/>`)}${repeat(7, (i) => `<ellipse cx="150" cy="490" rx="${40 + i * 54}" ry="380"/>`)}</g>
${repeat(26, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(130 + rnd() * 270).toFixed(0)}" r="${(rnd() * 0.9 + 0.3).toFixed(1)}" fill="#ffd9a0" opacity="${(rnd() * 0.4 + 0.1).toFixed(2)}"/>`)}
<g stroke="#8dffca">${repeat(4, (i) => `<ellipse cx="${O[0]}" cy="${O[1]}" rx="${52 + i * 52}" ry="${(52 + i * 52) * 0.42}" stroke-width="${i == 1 ? 2 : 1}" opacity="${i == 1 ? 0.7 : 0.22}" ${i == 1 ? "" : 'stroke-dasharray="3 5"'}/>`)}</g>
<path d="M${O[0]},${O[1]} L${N[0]},${N[1]}" stroke="#05020f" stroke-width="3" opacity=".3"/><path d="M${O[0]},${O[1]} L${F[0]},${F[1]}" stroke="#05020f" stroke-width="2" opacity=".3"/>
</g>
<circle cx="${N[0]}" cy="${N[1] - 30}" r="80" fill="url(#nearer-halo)"/>
</g>
<g id="nearer-hero">
<path d="${arc(O, F, 84)}" fill="none" stroke="#ff7a6a" stroke-width="7" opacity=".16" stroke-linecap="round"/>
<path d="${arc(O, F, 84)}" fill="none" stroke="#ff9a8a" stroke-width="2.6" stroke-dasharray="2 8" stroke-linecap="round" opacity=".95"/>
<path d="${arc(O, N, 78)}" fill="none" stroke="#2fe39a" stroke-width="13" opacity=".5" stroke-linecap="round" filter="url(#nearer-blur)"/>
<path d="${arc(O, N, 78)}" fill="none" stroke="url(#nearer-near)" stroke-width="5.5" stroke-linecap="round"/>
<path d="${arc(O, N, 78)}" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".85" transform="translate(-.8 -1.4)"/>
${pin(F[0], F[1], 1.15, "nearer-far", "#ff9a8a")}
${pin(N[0], N[1], 1.5, "nearer-near", "#8dffca")}
${pin(O[0], O[1], 2.1, "nearer-me", "#bfe0ff")}
<g stroke="#eafff3" stroke-linecap="round" stroke-width="2.4">${repeat(7, (i) => { const a = (-180 + i * 30) * Math.PI / 180, x = N[0], y = N[1] - 43; return `<path d="M${(x + Math.cos(a) * 30).toFixed(1)},${(y + Math.sin(a) * 30).toFixed(1)} L${(x + Math.cos(a) * (38 + (i % 2) * 6)).toFixed(1)},${(y + Math.sin(a) * (38 + (i % 2) * 6)).toFixed(1)}" opacity="${i % 2 ? 0.55 : 0.95}"/>`; })}</g>
${repeat(9, () => `<circle cx="${(40 + rnd() * 220).toFixed(0)}" cy="${(90 + rnd() * 180).toFixed(0)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
