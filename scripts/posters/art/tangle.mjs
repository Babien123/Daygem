/** Tangle: thick ropes knotted over and under each other from pegs to slots, one of them glowing gold all the way through. */
export default ({ rnd, repeat }) => {
  const xs = [48, 99, 150, 201, 252], y0 = 54, y1 = 278;
  const perm = [[0, 2, 1, 4, 3], [2, 0, 4, 1, 3], [3, 1, 4, 0, 2], [3, 4, 1, 2, 0]];
  const ys = [y0, 110, 166, 222, y1];
  const path = (t) => { let d = `M${xs[t]},${y0 - 14} V${y0}`, x = xs[t]; for (let k = 0; k < 4; k++) { const nx = xs[perm[k].indexOf(t)], a = ys[k], b = ys[k + 1], m = (b - a) * 0.5; d += ` C${x},${a + m} ${nx},${b - m} ${nx},${b}`; x = nx; } return [d + ` V${y1 + 16}`, x]; };
  const cols = ["#5aa2ff", "#b78cff", "#ff6f91", "#3fd6c0", "#ffcf52"];
  const dark = ["#17357a", "#3d2485", "#7a1c3c", "#0e5a52", "#9a5a08"];
  const gold = 4, order = [1, 3, 0, 2];
  const rope = (t) => { const [d] = path(t); return `<path d="${d}" stroke="#0a0624" stroke-width="17" opacity=".85"/><path d="${d}" stroke="${dark[t]}" stroke-width="12.5"/><path d="${d}" stroke="${cols[t]}" stroke-width="8" transform="translate(-1.2 0)"/><path d="${d}" stroke="#fff" stroke-width="1.6" opacity=".5" transform="translate(-3.4 0)"/>`; };
  const [gd, gx] = path(gold);
  return `<defs>
<radialGradient id="tangle-sky" cx="50%" cy="42%" r="90%"><stop offset="0" stop-color="#4b2fa8"/><stop offset=".45" stop-color="#231258"/><stop offset="1" stop-color="#090420"/></radialGradient>
<radialGradient id="tangle-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff3c2" stop-opacity=".95"/><stop offset=".4" stop-color="#ffcf52" stop-opacity=".4"/><stop offset="1" stop-color="#ffcf52" stop-opacity="0"/></radialGradient>
<linearGradient id="tangle-bar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8f7cff"/><stop offset=".5" stop-color="#3c2a9c"/><stop offset="1" stop-color="#1a1050"/></linearGradient>
<linearGradient id="tangle-gold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fffbe0"/><stop offset=".5" stop-color="#ffd558"/><stop offset="1" stop-color="#f09a1c"/></linearGradient>
<filter id="tangle-blur" x="-60%" y="-30%" width="220%" height="160%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<g id="tangle-bg">
<rect width="300" height="400" fill="url(#tangle-sky)"/>
<g stroke="#c9b6ff" opacity=".1">${repeat(11, (i) => `<path d="M${i * 30},0 V400" stroke-width="${i % 2 ? 0.6 : 1}"/>`)}${repeat(14, (i) => `<path d="M0,${i * 30} H300" stroke-width="${i % 2 ? 0.6 : 1}"/>`)}</g>
${repeat(28, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#ece2ff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="tangle-mid" fill="none" stroke-linecap="round">
<rect x="20" y="${y1 + 4}" width="260" height="30" rx="12" fill="#050214" opacity=".6" filter="url(#tangle-blur)"/>
<g transform="translate(5 9)" opacity=".4">${order.map((t) => `<path d="${path(t)[0]}" stroke="#05021a" stroke-width="15"/>`).join("")}</g>
${order.slice(0, 2).map(rope).join("")}
<path d="${gd}" stroke="#ffcf52" stroke-width="34" opacity=".4" filter="url(#tangle-blur)"/>
</g>
<g id="tangle-hero" fill="none" stroke-linecap="round">
${rope(order[2])}
<path d="${gd}" stroke="#3a1c04" stroke-width="18"/><path d="${gd}" stroke="#f09a1c" stroke-width="13.5"/><path d="${gd}" stroke="url(#tangle-gold)" stroke-width="9" transform="translate(-1.2 0)"/><path d="${gd}" stroke="#fff" stroke-width="2" opacity=".85" transform="translate(-3.4 0)"/>
${rope(order[3])}
<rect x="22" y="${y0 - 26}" width="256" height="20" rx="10" fill="url(#tangle-bar)" stroke="#0a0624" stroke-width="2"/><path d="M34,${y0 - 22} h232" stroke="#fff" stroke-width="1.4" opacity=".6"/>
<rect x="22" y="${y1 + 8}" width="256" height="20" rx="10" fill="url(#tangle-bar)" stroke="#0a0624" stroke-width="2"/><path d="M34,${y1 + 12} h232" stroke="#fff" stroke-width="1.4" opacity=".6"/>
${xs.map((x, i) => `<circle cx="${x}" cy="${y0 - 16}" r="${i === gold ? 9 : 6}" fill="${i === gold ? "#fff3c2" : "#1a1050"}" stroke="${i === gold ? "#ffcf52" : "#8f7cff"}" stroke-width="2.5"/><circle cx="${x}" cy="${y1 + 18}" r="6" fill="${x === gx ? "#fff3c2" : "#1a1050"}" stroke="${x === gx ? "#ffcf52" : "#8f7cff"}" stroke-width="2.5"/>`).join("")}
<circle cx="${xs[gold]}" cy="${y0 - 16}" r="34" fill="url(#tangle-halo)"/>
<g stroke="#fff3c2" stroke-width="2.2">${repeat(7, (i) => { const a = -3.3 + i * 0.58; return `<path d="M${(xs[gold] + Math.cos(a) * 15).toFixed(1)},${(y0 - 16 + Math.sin(a) * 15).toFixed(1)} L${(xs[gold] + Math.cos(a) * (22 + (i % 2) * 5)).toFixed(1)},${(y0 - 16 + Math.sin(a) * (22 + (i % 2) * 5)).toFixed(1)}" opacity="${i % 2 ? 0.9 : 0.6}"/>`; })}</g>
</g>`;
};
