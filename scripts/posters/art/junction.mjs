/** Junction: a tree of rails with two round switches; gems roll down and the lit route drops the pink one into its bin. */
export default ({ rnd, repeat }) => {
  const L = "M150,-10 V104 C150,142 62,130 62,178 V262", RB = "M150,104 C150,140 200,130 200,160 V178", BL = "M200,178 C200,208 152,200 152,232 V262", BR = "M200,178 C200,208 246,200 246,232 V262";
  const bins = [[62, "#3ee6c1", "#0b6b5c"], [152, "#ffc24d", "#8a5a08"], [246, "#ff6b8a", "#8a1634"]];
  const sw = (x, y, a) => `<circle cx="${x + 3}" cy="${y + 5}" r="25" fill="#0a0420" opacity=".7"/><circle cx="${x}" cy="${y}" r="25" fill="url(#junction-knob)"/><circle cx="${x}" cy="${y}" r="24" fill="none" stroke="#fff" stroke-width="1.6" opacity=".7"/><circle cx="${x}" cy="${y}" r="16" fill="#1b0f44"/><path d="M${x},${y} l${(Math.cos(a) * 21).toFixed(1)},${(Math.sin(a) * 21).toFixed(1)}" stroke="#2a0d5a" stroke-width="12" stroke-linecap="round"/><path d="M${x},${y} l${(Math.cos(a) * 21).toFixed(1)},${(Math.sin(a) * 21).toFixed(1)}" stroke="url(#junction-lever)" stroke-width="8" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="5" fill="#fff"/>`;
  return `<defs>
<radialGradient id="junction-sky" cx="50%" cy="38%" r="88%"><stop offset="0" stop-color="#8a2fb0"/><stop offset=".5" stop-color="#3f1470"/><stop offset="1" stop-color="#0e0424"/></radialGradient>
<radialGradient id="junction-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff8fb0" stop-opacity=".7"/><stop offset=".5" stop-color="#ff5a8a" stop-opacity=".2"/><stop offset="1" stop-color="#ff5a8a" stop-opacity="0"/></radialGradient>
<linearGradient id="junction-knob" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3e9ff"/><stop offset=".45" stop-color="#b79cff"/><stop offset="1" stop-color="#5a3ac9"/></linearGradient>
<linearGradient id="junction-lever" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#ffe08a"/></linearGradient>
${bins.map((b, i) => `<linearGradient id="junction-g${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="${b[1]}"/><stop offset="1" stop-color="${b[2]}"/></linearGradient>`).join("")}
<filter id="junction-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="junction-bg">
<rect width="300" height="400" fill="url(#junction-sky)"/>
<g stroke="#e0b3ff" stroke-width="1" opacity=".08">${repeat(9, (i) => `<path d="M${-60 + i * 50},0 l160,400 M${360 - i * 50},0 l-160,400"/>`)}</g>
<g stroke="#f0c9ff" stroke-linecap="round" opacity=".18">${repeat(14, () => `<path d="M${(rnd() * 300).toFixed(0)},${(rnd() * 330 - 20).toFixed(0)} v${(20 + rnd() * 60).toFixed(0)}" stroke-width="${(rnd() * 1.4 + 0.5).toFixed(1)}"/>`)}</g>
${repeat(26, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#f3e0ff" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="junction-mid">
<ellipse cx="152" cy="322" rx="128" ry="14" fill="#06020f" opacity=".65"/>
<circle cx="246" cy="250" r="96" fill="url(#junction-halo)"/>
<g fill="none" stroke-linecap="round">
<path d="${L} ${RB} ${BL} ${BR}" stroke="#0a0420" stroke-width="24" opacity=".6" transform="translate(4 6)"/>
<path d="${L} ${RB} ${BL} ${BR}" stroke="#241050" stroke-width="22"/>
<path d="${L} ${RB} ${BL} ${BR}" stroke="#4a2c96" stroke-width="16"/>
<path d="${L} ${RB} ${BL} ${BR}" stroke="#1a0b3c" stroke-width="8"/>
<path d="M150,-10 V104 ${RB} ${BR}" stroke="#ff8fb0" stroke-width="14" opacity=".4" filter="url(#junction-blur)"/>
<path d="M150,-10 V104 ${RB} ${BR}" stroke="#ffd0dc" stroke-width="5"/>
<path d="M150,-10 V104 ${RB} ${BR}" stroke="#fff" stroke-width="1.6"/>
<path d="${L} ${RB} ${BL} ${BR}" stroke="#b79cff" stroke-width="1.2" opacity=".6" transform="translate(-7 -1)"/>
</g>
${bins.map((b, i) => `<path d="M${b[0] - 33},258 h66 l-6,36 q-1,6 -8,6 h-38 q-7,0 -8,-6Z" fill="#12072c" stroke="${b[1]}" stroke-width="${i === 2 ? 3 : 2}" stroke-linejoin="round"/><path d="M${b[0] - 33},258 h66" stroke="url(#junction-g${i})" stroke-width="7" stroke-linecap="round"/><ellipse cx="${b[0]}" cy="268" rx="24" ry="5" fill="${b[1]}" opacity="${i === 2 ? 0.6 : 0.25}"/>`).join("")}
</g>
<g id="junction-hero">
${sw(150, 104, 0.9)}${sw(200, 178, 0.95)}
<circle cx="62" cy="206" r="15" fill="#04121a" opacity=".5" transform="translate(3 5)"/>
<circle cx="62" cy="206" r="15" fill="url(#junction-g0)"/><circle cx="57" cy="200" r="4.5" fill="#fff"/>
<g transform="translate(150 44)"><path d="M0,-19 L17,0 L0,19 L-17,0Z" fill="#3a2004" opacity=".5" transform="translate(3 5)"/><path d="M0,-19 L17,0 L0,19 L-17,0Z" fill="url(#junction-g1)" stroke="#fff3c4" stroke-width="1.4" stroke-linejoin="round"/><path d="M0,-19 L17,0 L0,0Z" fill="#fff" opacity=".35"/><path d="M0,0 L17,0 L0,19Z" fill="#000" opacity=".18"/></g>
<g stroke="#ffe08a" stroke-linecap="round" stroke-width="2" opacity=".6"><path d="M142,14 v-22 M158,18 v-16"/></g>
<circle cx="238" cy="216" r="34" fill="#ff5a8a" opacity=".6" filter="url(#junction-blur)"/>
<g transform="translate(240 214) rotate(14)"><path d="M0,-19 L18,13 L-18,13Z" fill="#3a0414" opacity=".5" transform="translate(3 5)"/><path d="M0,-19 L18,13 L-18,13Z" fill="url(#junction-g2)" stroke="#ffe0e8" stroke-width="1.6" stroke-linejoin="round"/><path d="M0,-19 L0,13 L-18,13Z" fill="#fff" opacity=".3"/></g>
<g stroke="#ffd0dc" stroke-linecap="round" stroke-width="2.4"><path d="M222,180 l-5,-12 M236,176 l-2,-14 M250,182 l5,-11" opacity=".8"/></g>
<g stroke="#fff" stroke-linecap="round" stroke-width="2.4">${repeat(5, (i) => `<path d="M${222 + i * 12},${250 - (i % 2) * 4} l${(i - 2) * 3},-${8 + (i % 2) * 5}" opacity="${i % 2 ? 0.9 : 0.6}"/>`)}</g>
<path d="M176,96 l3,8 l8,3 l-8,3 l-3,8 l-3,-8 l-8,-3 l8,-3Z" fill="#fff"/>
${repeat(10, () => `<circle cx="${(30 + rnd() * 250).toFixed(0)}" cy="${(30 + rnd() * 240).toFixed(0)}" r="${(rnd() * 1.8 + 0.6).toFixed(1)}" fill="#ffe9f4" opacity="${(rnd() * 0.5 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
