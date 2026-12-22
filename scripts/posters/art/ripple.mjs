/** Ripple: clear windows in the pond mist show rings sweeping out from a stone that fell unseen. */
export default ({ rnd, repeat }) => {
  const sx = 104, sy = 150;
  const win = [[204, 132, 64], [96, 248, 46], [232, 256, 30]];
  const rings = (w, c, dx = 0) => repeat(10, (i) => `<circle cx="${sx + dx}" cy="${sy + dx}" r="${40 + i * 26}" stroke="${c}" stroke-width="${w}" opacity="${(1 - i * 0.055).toFixed(2)}"/>`);
  return `<defs>
<radialGradient id="ripple-mist" cx="40%" cy="36%" r="95%"><stop offset="0" stop-color="#5f93a4"/><stop offset=".5" stop-color="#2c5266"/><stop offset="1" stop-color="#0a1a26"/></radialGradient>
<radialGradient id="ripple-water" gradientUnits="userSpaceOnUse" cx="${sx}" cy="${sy}" r="230"><stop offset="0" stop-color="#3ff0e0"/><stop offset=".45" stop-color="#0c9aa8"/><stop offset="1" stop-color="#063a5a"/></radialGradient>
<radialGradient id="ripple-glow"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".95"/><stop offset=".3" stop-color="#ffd25a" stop-opacity=".45"/><stop offset="1" stop-color="#ffd25a" stop-opacity="0"/></radialGradient>
<radialGradient id="ripple-puff"><stop offset="0" stop-color="#e6f2f4" stop-opacity=".5"/><stop offset="1" stop-color="#e6f2f4" stop-opacity="0"/></radialGradient>
<linearGradient id="ripple-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#bfe9ee" stop-opacity=".5"/><stop offset="1" stop-color="#0a2a38" stop-opacity=".9"/></linearGradient>
<clipPath id="ripple-win">${win.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("")}</clipPath>
<filter id="ripple-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="ripple-bg">
<rect width="300" height="400" fill="url(#ripple-mist)"/>
<g fill="none">${rings(1.2, "#e6f6f8").replace(/opacity="([\d.]+)"/g, (m, o) => `opacity="${(o * 0.13).toFixed(3)}"`)}</g>
${repeat(22, () => `<ellipse cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" rx="${(40 + rnd() * 70).toFixed(0)}" ry="${(14 + rnd() * 26).toFixed(0)}" fill="url(#ripple-puff)" opacity="${(rnd() * 0.5 + 0.25).toFixed(2)}"/>`)}
</g>
<g id="ripple-mid">
<circle cx="${sx}" cy="${sy}" r="70" fill="url(#ripple-glow)" opacity=".8"/>
${win.map(([x, y, r]) => `<circle cx="${x + 4}" cy="${y + 7}" r="${r + 5}" fill="#06141c" opacity=".55" filter="url(#ripple-blur)"/>`).join("")}
<g clip-path="url(#ripple-win)">
<rect width="300" height="400" fill="url(#ripple-water)"/>
<g fill="none">${rings(4, "#04303f", 2.5)}${rings(2.4, "#eaffff")}</g>
<g fill="none" stroke="#fff" stroke-width=".8" opacity=".3">${repeat(10, (i) => `<circle cx="${sx}" cy="${sy}" r="${53 + i * 26}"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(60 + rnd() * 240).toFixed(0)}" r="${(rnd() * 1.3 + 0.4).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.6 + 0.2).toFixed(2)}"/>`)}
</g>
</g>
<g id="ripple-hero">
${win.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#0a2a38" stroke-width="5" opacity=".4"/><circle cx="${x}" cy="${y}" r="${r + 1}" fill="none" stroke="url(#ripple-rim)" stroke-width="3"/><path d="M${(x - r * 0.72).toFixed(1)},${(y - r * 0.52).toFixed(1)} A${r * 0.89},${r * 0.89} 0 0 1 ${(x - r * 0.2).toFixed(1)},${(y - r * 0.87).toFixed(1)}" fill="none" stroke="#fff" stroke-width="${(r / 14).toFixed(1)}" stroke-linecap="round" opacity=".55"/>`).join("")}
${repeat(7, () => `<ellipse cx="${(rnd() * 300).toFixed(0)}" cy="${(40 + rnd() * 260).toFixed(0)}" rx="${(36 + rnd() * 40).toFixed(0)}" ry="${(8 + rnd() * 10).toFixed(0)}" fill="url(#ripple-puff)" opacity=".5"/>`)}
<circle cx="${sx}" cy="${sy}" r="19" fill="none" stroke="#ffe9a0" stroke-width="1.8" stroke-dasharray="3 5" opacity=".95"/>
<circle cx="${sx}" cy="${sy}" r="30" fill="none" stroke="#ffe9a0" stroke-width="1" opacity=".45"/>
<circle cx="${sx}" cy="${sy}" r="8" fill="#fff7d6" stroke="#ffb82e" stroke-width="3"/>
<path d="M${sx},${sy - 48} v20 M${sx},${sy + 28} v20 M${sx - 48},${sy} h20 M${sx + 28},${sy} h20" stroke="#ffe9a0" stroke-width="2" stroke-linecap="round" opacity=".8"/>
</g>`;
};
