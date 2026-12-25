/** Capital Run: a road trip hopping capital to capital up South America, Buenos Aires to Caracas, each hop across one border. Real outlines. */
const RT = ["M202.5 200.3l.7 12.9 5.5 2.4 .1 2.1 2.9 2.1-3.5 5.6-8.9 3.4-4.2 .2 1.6 1.5 .5 4.7-3.5 1.5-4.9-.1 1.8 3.8 2.1 .6 1.6-1.4 1.2 1.6-4.2 .8 2.4 .4-2.1 2.4 .6 4.4-3.5 1.6-.8 2.7 3.6 2.2 3.4 .3-.8 1.7 1.3 0-3.3 3.9 .4 3-3 1 1.7 0-1.1 1.4-.1 1.7 1.5 1.2-1 .4 3.8 1.4-9.6 1.3-3-3.3-2 .7-3-2.9 1.3-2.9-1.2-2.6 .3-4-1.7-3 .6-1.3-2.8-.8 2.2-1.4-2.1 .2-1.5-3.3-1.5-.4-1-2.2 .7-.8-2.6-3.8-.9-5.4 1.2-1.4-3.6-4.8 1.5-2.9-1.7-2.3 1-3.5-1.2-2.8-5.2-5.2 .9-3.9-1.7-2.3 .1-3 1.2-4.4 1.6-1-1.6-1.3-2-5.5 3.5-2.7-.9-3.7 2.5-3.9 6.5 .1 1.7 1.5 .6-2.7 4.1-.9 8.6 4 14.2 2.5-1.6 6.6 10.6-1.5 2.7-3.3-.3-3 2.8-.1 1.4 4.4-6 4.4zM197.3 278.9l-3.1-6.1 5.3 3.1 6 .6-2.8 1.7z","M190.9 170.4l2.1 2.3 .5 3.4 8.2-.7 3.1 4.7 4.5-.4 .2 7.8-2.7 3.3-10.6 1.5 1.6-6.6-14.2-2.5-7.7-3.4 .7-8.4 9.8-3z","M144.4 171.1l-.8-.8 2-3.2-3.1-1.6 .5-1.4-1.3-1.2 1.2-2.3-1.9-3.7 .7-1.4-5.4-3.9 4-.3 6.8-5.4 4.4-1.5 1.8 4.6 2.3 1.8 19.7 2 2.3 3.7-1.2 .3 2.8 3.2 7.2-1.2 .7 2.9 4.5 2.3-.5 6.3-4.7-1.9-9.8 3-.7 8.4-4.8 .2-.8 2.8-1.7-1.5-6.5-.1-2.5 3.9-1.8 .6-6.9-6.5-.2-3.3z","M127.1 131.9l-3.4 .5-7.3 4.8 .6 4.2-2 1.9-.2 2.2 5.8 3.3-.4 1.5 3.4-.5 1.3 1.3 3.7-1 2.2-2.2 1.4 4.8 4.1-1.1 5.4 3.9-.7 1.4 1.9 3.7-1.2 2.3 1.3 1.2-.5 1.4 3.1 1.6-2.7 7.1-26.7-5.8-2.7-1.8-.1-1.6-8.1-4.9-7.9-6.8-7.1-4.3-5.4-1 .5-1.5-3-2.4 2.4-4.9 1.2 1.3-1.1 .7 .6 1.3 3.3-.8 3 .9 .8-5.4 5.7-4.1 3.3-4.2 .2-3.1-2-1 1.5-.6 7.6 2.1 4.2 2.8 7.7-2.4 4.1 .6-1.4 3.9z","M101.1 124.4l-1.3 .4 2 1-.2 3.1-3.3 4.2-5.7 4.1-.8 5.4-3-.9-3.3 .8-.6-1.3 1.1-.7-1.2-1.3 1.4-3.1-1.1-1.4 .3 1.6-1.2 .8-3.1-.7-1.3-3.6 1.9-2-1.1-.5 1.2-2-.7-2.1 4-3 7 1.7 4.4-1.2z","M105.2 85.3l-4.7 4.2-1.2 5.5 2.4-.3 2.7 2.4 .2 2 2.4 1 7.7-1.4 3.7 1.9 7.9-1.9 .2 5.3 3.3 2.8-1.6 2.3 3.1 .6 2.4 2.8-.6 .7-2.3-2.5-1.8 1.6-7.8 1.7 .7 2 2.2-.5 1.1 1.1-3.6 1 .7 2.1 3.8 2.6 1 9.6-3.6-.7 1.4-3.9-4.1-.6-7.7 2.4-9.9-4.9-6.7-.5-4.4 1.2-7.9-2.1 1.6-.8-.6-1.8 2.7-1.8 1.7-4.3-2.1-.5 .4-1.7-1.8-2.2 .9-1-4.1-3.7 .1-1.5 2-1.4-1.4-1.8 3.1 1.5-1.2-1.7 4.4-3.8-1-2 2.6-3.7 2.2 .6 .5-1.8 3.4-.7 5.4-4.7 2-.2z","M154.8 85.7l1.1 .7-3 2.9 2.1 1.2-3 1.6-.3 2.4 4.2 2.5-7.7 4.2-.2 1.4-8.7-.5 3.1 1.6 1.8 3.1 3 .3-7.4 6.3-5.9-.5-2.6-3.2-3.1-.6 1.6-2.3-3.3-2.8-.2-5.3-7.9 1.9-3.7-1.9-7.7 1.4-2.4-1-.2-2-2.7-2.4-2.4 .3 1.2-5.5 4.7-4.2-2.4 1.4 2.4 2.4-1.4 2.9 2.5 1.8 1.7-.6 .3-1.8-3.1-2.7 6.5-3.6-2.3-.8 .8-1.1 2.2 1.7 5.3-.1 1.7 1.8 7.7-2 5.1 .7 5.3-2.4-2.4 .1 9.9-2.2-4.1 1.4 3.2 1.7 2.9-.9 3.8 1-1.1 2.5-1.6 .3z"]; // Argentina, Paraguay, Bolivia, Peru, Ecuador, Colombia, Venezuela
const REST = "M134 113l6 0 7-6-3 0-2-3-3-2 9 1 1-2 6-3 0-2 3 0 0 2 3 1 0 4 2 3 4 1 6-4 5 0 0-2 12-2 5-7 5 6 3 1 1 1-4 5-2 4-3 1 7-3 3 3 4-1 0 3 1-3 3-2 0-2 3-1 13 2 0 2 1 0 0 3 1-3 0 1 3-2 15 0 13 5 7 0 5 9-1 4-7 7-2 4-3 1 2 16-2 2 0 4-3 5 0 3-3 3-10 2-12 9-2 0 1 0 0 2 1 8-9 12 4-6-3-1 0 2-5 11-1-2 1-2-2-1-8-3-1 1-4-2-3 0 5-7 6-4 0-3-2-2-2 1 0-5-4 0-3-5-9 1 0-3-2-3 1 0-1-1 1-5-5-2-1-3-7 1-3-3 2 0-3-4-19-2-3-2-1-5-5 2-7 5-8 2-1-5-2 2-4 1-1-1-4 0 1-1-6-4 2-4-1-4 8-5 3 0-1-10-4-2 0-2 3-1-3-1-1-2 10-3zM207 105l5-1-1 4-7 2-2-5zM142 174l2-3 3 1 1 3 3 1 0 3 6 7 4-1 0 4-4 3 4 6-2 1-1 5 0 3 1 2 0 4 6 8-1 3 2 3-2 3 4 4-1 4 3 7-1 1 4 6 3 0-3 1 3 1-1 1 2 3 1 7-1 3 3 2 2 0 3 3 9-1-5 2 0 4-3-1 2 0 0-2-2 2-2 0 0-1 3-2-3 1 0 2-2 0 1-2-2 1-2-1 5-1-2-2-1 0 2 1-2 1-6-2 0-2 3 1 0-1 0 1-3-1 1-1-1-1 1 0-1-2-1 2 0-3-3-1 4-1-2-1-1 2-1-1 1-1-2-2-4 1 1-2-1-1 3-2 0 3 1-2 1 2-1-3 2 0-2-1 1-2-2-1-2-6 2 0-2-1 0-1-3 2-2-2-1-6-4-5 1-1-1-14-5-11-1-9-3-9-1-6zM194 273l3 6-8 1 4-1-2-1 0-1 1 1 3 0-3-1 1-2-2 1-1-2zM220 209l-4 4-10 0-3-2-1-10 3-1 4 2 1-1 8 3 2 1-1 2zM155 96l-3-2 0-2 3-1-2-2 3-3-1 0 7 2 1 3 1-2 5 2 1 3-3 1 0 2 9 6-11 3-4-3 0-4-1-1-2 0 0-2zM182 91l-1 2 4 3 0 2-2 2-5 1 0 2-3 0-8-6 0-2 3-1 0-3 11-2 1 0zM183 100l2-4-4-3 2-4 4 1 7 3-3 6zM84 100l1 2-2 3-3-2 1-1 2 0-8-1-3 3 2 2-3 2-1-2-1 1-5-1-2 1-1-4 7 1 8-5z";
const CAPS = [[203.9,214],[197.9,185.5],[148.6,166.9],[108.7,161.6],[88.3,127.8],[100.8,109],[124.5,85.5]];
export default ({ rnd, repeat }) => {
  const hop = (a, b, lift) => `M${a[0]},${a[1]} Q${((a[0] + b[0]) / 2).toFixed(1)},${((a[1] + b[1]) / 2 - lift).toFixed(1)} ${b[0]},${b[1]}`;
  const hops = CAPS.slice(1).map((b, i) => hop(CAPS[i], b, 20 + Math.hypot(b[0] - CAPS[i][0], b[1] - CAPS[i][1]) * 0.42)).join(" ");
  const flat = "M" + CAPS.map((p) => p.join(",")).join(" L");
  const star = (r) => "M" + Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.42 : r; return `${(Math.cos(a) * q).toFixed(1)},${(Math.sin(a) * q).toFixed(1)}`; }).join("L") + "Z";
  const [hx, hy] = CAPS[6];
  return `<defs>
<radialGradient id="capitalrun-sky" cx="42%" cy="18%" r="100%"><stop offset="0" stop-color="#ffab52"/><stop offset=".28" stop-color="#d9512f"/><stop offset=".6" stop-color="#5c1638"/><stop offset="1" stop-color="#12040f"/></radialGradient>
<linearGradient id="capitalrun-land" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3d2a66"/><stop offset="1" stop-color="#1d1038"/></linearGradient>
<linearGradient id="capitalrun-rt" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#15808a"/><stop offset=".55" stop-color="#3fd6c4"/><stop offset="1" stop-color="#d9fff2"/></linearGradient>
<radialGradient id="capitalrun-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff3c0" stop-opacity=".85"/><stop offset=".4" stop-color="#ffd166" stop-opacity=".3"/><stop offset="1" stop-color="#ffd166" stop-opacity="0"/></radialGradient>
<linearGradient id="capitalrun-pin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbe6"/><stop offset=".5" stop-color="#ffd166"/><stop offset="1" stop-color="#f08a2c"/></linearGradient>
<path id="capitalrun-rest" d="${REST}"/>${RT.map((d, i) => `<path id="capitalrun-r${i}" d="${d}"/>`).join("")}
<g id="capitalrun-all"><use href="#capitalrun-rest"/>${RT.map((d, i) => `<use href="#capitalrun-r${i}"/>`).join("")}</g>
<filter id="capitalrun-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<g id="capitalrun-bg">
<rect width="300" height="400" fill="url(#capitalrun-sky)"/>
<path d="${repeat(13, (i) => `M${-140 + i * 44},410L${40 + i * 26},-10`)}${repeat(9, (i) => `M-10,${60 + i * 44}L310,${-20 + i * 44}`)}" stroke="#ffd9a8" opacity=".13"/>
${repeat(14, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.1 + 0.3).toFixed(1)}" fill="#ffe9d0" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="capitalrun-mid">
<use href="#capitalrun-all" transform="translate(10 22)" fill="#0c020a" opacity=".6" filter="url(#capitalrun-blur)"/>
${repeat(5, (i) => `<use href="#capitalrun-all" transform="translate(0 ${(5 - i) * 2.1})" fill="${i === 4 ? "#2a1650" : "#150826"}" stroke="${i === 4 ? "#2a1650" : "#150826"}" stroke-width="1.4" stroke-linejoin="round"/>`)}
<use href="#capitalrun-rest" fill="url(#capitalrun-land)" stroke="#6a55a8" stroke-width=".8" stroke-linejoin="round"/>
${RT.map((d, i) => `<use href="#capitalrun-r${i}" fill="url(#capitalrun-rt)" stroke="#0a2a36" stroke-width="1" stroke-linejoin="round" opacity="${(0.62 + i * 0.063).toFixed(2)}"/>`).join("")}
<use href="#capitalrun-r6" fill="none" stroke="#f2fff9" stroke-width="1.5" stroke-linejoin="round"/>
<path d="${flat}" fill="none" stroke="#06202a" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="1 5" opacity=".7"/>
</g>
<g id="capitalrun-hero">
<circle cx="${hx}" cy="${hy - 24}" r="56" fill="url(#capitalrun-halo)"/>
<path d="${hops}" fill="none" stroke="#ffd166" stroke-width="9" stroke-linecap="round" opacity=".4" filter="url(#capitalrun-blur)"/>
<path d="${hops}" fill="none" stroke="#7a2a10" stroke-width="5.5" stroke-linecap="round" opacity=".5"/>
<path d="${hops}" fill="none" stroke="#fff6d6" stroke-width="3" stroke-linecap="round"/>
${CAPS.slice(0, 6).map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="${7 + (i === 0 ? 1 : 0)}" ry="5" fill="#12040f" stroke="#fff6d6" stroke-width="2"/><ellipse cx="${x}" cy="${y}" rx="2.6" ry="1.9" fill="#ffd166"/>`).join("")}
<g fill="none" stroke="#fff6d6"><ellipse cx="${hx}" cy="${hy}" rx="13" ry="9" stroke-width="2"/><ellipse cx="${hx}" cy="${hy}" rx="23" ry="16" stroke-width="1.2" opacity=".55"/></g>
<g transform="translate(${hx} ${hy})">
<ellipse cx="3" cy="2" rx="9" ry="4" fill="#12040f" opacity=".6"/>
<path d="M0,0 C-19,-24 -23,-34 -23,-45 A23,23 0 1 1 23,-45 C23,-34 19,-24 0,0Z" fill="url(#capitalrun-pin)" stroke="#5c1a10" stroke-width="1.6"/>
<circle cy="-45" r="15" fill="#3a0f2a"/>
<path d="${star(11)}" transform="translate(0 -45)" fill="#fff6d6"/>
<path d="M-16,-55 A19,19 0 0 1 -4,-65" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>
</g>
<g stroke="#fff6d6" stroke-width="2.2" stroke-linecap="round">${repeat(5, (i) => { const a = (-150 + i * 30) * Math.PI / 180, r0 = 78 - 45, r1 = r0 + 7 + (i % 2) * 5; return `<path d="M${(hx + Math.cos(a) * r0).toFixed(1)},${(hy - 45 + Math.sin(a) * r0).toFixed(1)} L${(hx + Math.cos(a) * r1).toFixed(1)},${(hy - 45 + Math.sin(a) * r1).toFixed(1)}" opacity="${i % 2 ? 0.6 : 0.9}"/>`; })}</g>
${repeat(10, () => `<circle cx="${(40 + rnd() * 220).toFixed(0)}" cy="${(30 + rnd() * 250).toFixed(0)}" r="${(rnd() * 1.5 + 0.6).toFixed(1)}" fill="#ffe9b8" opacity="${(rnd() * 0.5 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
