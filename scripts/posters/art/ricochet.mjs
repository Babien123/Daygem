/** Ricochet: a glowing ball zig-zags off the paddle and the wall and smashes a gem brick out of the wall, shards flying. */
export default ({ rnd, repeat }) => {
  const C = ["#9d7dff", "#2fd9a4", "#ff6fae", "#ffd23f", "#4da3ff", "#ff7a4d"];
  const gone = { 14: 1, 15: 1, 16: 1, 20: 1, 21: 1, 22: 1 };
  const B = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) if (!gone[r * 6 + c]) B.push([40 + c * 37, 52 + r * 19, C[(r + c) % 6], r * 6 + c]);
  const pts = [[112, 266], [34, 196], [158, 92], [206, 186]];
  const seg = (i, col, w, o) => `<path d="M${pts[i]} L${pts[i + 1]}" stroke="${col}" stroke-width="${w}" opacity="${o}"/>`;
  return `<defs>
<radialGradient id="ricochet-sky" cx="50%" cy="38%" r="85%"><stop offset="0" stop-color="#1f5fa8"/><stop offset=".5" stop-color="#0d2c5c"/><stop offset="1" stop-color="#040a1c"/></radialGradient>
<radialGradient id="ricochet-ball" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fffbe6"/><stop offset=".45" stop-color="#ffb347"/><stop offset="1" stop-color="#d9480f"/></radialGradient>
<radialGradient id="ricochet-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd58a" stop-opacity=".85"/><stop offset=".4" stop-color="#ff8a3d" stop-opacity=".3"/><stop offset="1" stop-color="#ff8a3d" stop-opacity="0"/></radialGradient>
<linearGradient id="ricochet-gem" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".32"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#030a20" stop-opacity=".4"/></linearGradient>
<linearGradient id="ricochet-pad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6e0ff"/><stop offset=".5" stop-color="#a497ff"/><stop offset="1" stop-color="#4a3bb8"/></linearGradient>
<linearGradient id="ricochet-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4de1ff" stop-opacity="0"/><stop offset="1" stop-color="#4de1ff" stop-opacity=".16"/></linearGradient>
<filter id="ricochet-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<g id="ricochet-bg">
<rect width="300" height="400" fill="url(#ricochet-sky)"/>
<g stroke="#7fd8ff" opacity=".09">${repeat(9, (i) => `<path d="M${30 + i * 30},36 V400"/>`)}${repeat(12, (i) => `<path d="M30,${36 + i * 30} H270"/>`)}</g>
<rect x="28" y="36" width="244" height="400" rx="16" fill="#030a1c" opacity=".42"/>
<rect x="28" y="200" width="244" height="200" fill="url(#ricochet-floor)"/>
<rect x="28" y="36" width="244" height="400" rx="16" fill="none" stroke="#4de1ff" stroke-width="7" opacity=".16"/>
<rect x="28" y="36" width="244" height="400" rx="16" fill="none" stroke="#9eeaff" stroke-width="2" opacity=".8"/>
${repeat(26, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#d9f3ff" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="ricochet-mid">
${B.map(([x, y, c, k]) => `<rect x="${x}" y="${y}" width="35" height="17" rx="4" fill="${k === 3 ? "#565a6a" : c}"${k === 10 || k === 18 ? ' opacity=".55"' : ""}/>`).join("")}
<rect x="77" y="90" width="35" height="17" rx="4" fill="#fff6c2" opacity=".5"/><rect x="74" y="87" width="41" height="23" rx="6" fill="none" stroke="#fff3a8" stroke-width="2" opacity=".7"/>
<path d="${B.map(([x, y]) => `M${x},${y}h35v17h-35z`).join("")}" fill="url(#ricochet-gem)"/>
<path d="${B.map(([x, y]) => `M${x + 4},${y + 2.5}h22`).join("")}" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".65"/>
<path d="${B.map(([x, y]) => `M${x + 6},${y + 16}h25`).join("")}" stroke="#03081c" stroke-width="2" stroke-linecap="round" opacity=".4"/>
<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M${pts.join(" L")}" stroke="#4de1ff" stroke-width="12" opacity=".4" filter="url(#ricochet-blur)"/>
${seg(0, "#4de1ff", 3, 0.5)}${seg(1, "#7ff0ff", 4.5, 0.8)}${seg(2, "#eaffff", 7, 1)}</g>
<g fill="none" stroke="#bff4ff">${[[34, 196, 0], [112, 262, 1]].map(([x, y, i]) => `<circle cx="${x}" cy="${y}" r="${9 - i * 2}" opacity="${0.6 - i * 0.2}" stroke-width="1.6"/><circle cx="${x}" cy="${y}" r="${18 - i * 4}" opacity="${0.28 - i * 0.1}"/>`).join("")}</g>
<ellipse cx="150" cy="352" rx="110" ry="12" fill="#02050f" opacity=".5"/>
</g>
<g id="ricochet-hero">
<circle cx="158" cy="92" r="44" fill="url(#ricochet-halo)"/>
<g stroke="#fff" stroke-linecap="round">${repeat(10, (i) => { const a = i * 0.628 + 0.2, l = i % 2 ? 22 : 13; return `<path d="M${(158 + Math.cos(a) * 12).toFixed(0)},${(92 + Math.sin(a) * 12).toFixed(0)} L${(158 + Math.cos(a) * (12 + l)).toFixed(0)},${(92 + Math.sin(a) * (12 + l)).toFixed(0)}" stroke-width="${i % 2 ? 2.6 : 1.5}" opacity="${i % 2 ? 0.95 : 0.6}"/>`; })}</g>
${repeat(11, (i) => { const a = 0.2 + i * 0.27 + rnd() * 0.2, d = 22 + rnd() * 50, x = 158 + Math.cos(a) * d * 1.1, y = 98 + Math.sin(a) * d, s = 4 + rnd() * 6; return `<path d="M0,${(-s).toFixed(1)} L${(s * 0.9).toFixed(1)},${(s * 0.3).toFixed(1)} L${(-s * 0.6).toFixed(1)},${(s * 0.8).toFixed(1)}Z" transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${(rnd() * 360).toFixed(0)})" fill="${["#f3cf6a", "#fff3c4", "#a497ff", "#f08fb8"][i % 4]}" opacity="${(0.6 + rnd() * 0.4).toFixed(2)}"/>`; })}
<circle cx="158" cy="92" r="8" fill="#fff"/>
<circle cx="206" cy="186" r="62" fill="url(#ricochet-halo)"/>
<g fill="url(#ricochet-ball)">${repeat(4, (i) => `<circle cx="${(206 - (4 - i) * 8).toFixed(0)}" cy="${(186 - (4 - i) * 15.6).toFixed(0)}" r="${12 + i * 3}" opacity="${(0.1 + i * 0.09).toFixed(2)}"/>`)}</g>
<circle cx="209" cy="191" r="27" fill="#7a1f05" opacity=".5"/>
<circle cx="206" cy="186" r="27" fill="url(#ricochet-ball)"/>
<circle cx="206" cy="186" r="26" fill="none" stroke="#fff" stroke-width="1.6" opacity=".55"/>
<ellipse cx="196" cy="174" rx="9" ry="5" fill="#fff" opacity=".9" transform="rotate(-35 196 174)"/>
<rect x="66" y="270" width="98" height="19" rx="9.5" fill="#150c4a"/>
<rect x="62" y="264" width="98" height="19" rx="9.5" fill="url(#ricochet-pad)"/>
<rect x="63" y="265" width="96" height="17" rx="8.5" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.4"/>
<path d="M76,269 h50" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>
<ellipse cx="112" cy="263" rx="34" ry="5" fill="#bff4ff" opacity=".5"/>
<g transform="translate(246 262) rotate(12)"><rect x="-11" y="-17" width="22" height="34" rx="11" fill="#0a5c46"/><rect x="-13" y="-20" width="22" height="34" rx="11" fill="#5fd0b0"/><rect x="-13" y="-20" width="22" height="34" rx="11" fill="url(#ricochet-gem)"/><path d="M-2,-11 v16 M-10,-3 h16" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/></g>
<path d="M246,230 v-26 M254,234 v-16 M238,234 v-14" stroke="#9ff5dc" stroke-width="1.6" stroke-linecap="round" opacity=".5"/>
<g fill="#fff"><path d="M250,120 l2,7 l7,2 l-7,2 l-2,7 l-2,-7 l-7,-2 l7,-2Z" opacity=".85"/></g>
</g>`;
};
