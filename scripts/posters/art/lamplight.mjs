/** Lamplight: one lantern on a dark tiled floor, its light running down the row and column until walls stop it. */
export default ({ rnd, repeat }) => {
  const A = 27, B = 15.6, OX = 150, OY = 128;
  const P = (u, v, z = 0) => `${(OX + (u - v) * A).toFixed(1)},${(OY + (u + v) * B - z).toFixed(1)}`;
  const quad = (u0, v0, u1, v1, z = 0) => `M${P(u0, v0, z)} L${P(u1, v0, z)} L${P(u1, v1, z)} L${P(u0, v1, z)}Z`;
  const walls = new Set(["2,0", "4,2", "0,0", "1,4", "4,4"]);
  const lit = (u, v) => (u === 2 && v > 0) || (v === 2 && u < 4);
  const cube = (u, v, h) => `<path d="M${P(u, v + 1)} L${P(u + 1, v + 1)} L${P(u + 1, v + 1, h)} L${P(u, v + 1, h)}Z" fill="#4a3d8c"/><path d="M${P(u + 1, v + 1)} L${P(u + 1, v)} L${P(u + 1, v, h)} L${P(u + 1, v + 1, h)}Z" fill="#150f36"/><path d="${quad(u, v, u + 1, v + 1, h)}" fill="#6a5cb8" stroke="#b9a8ff" stroke-opacity=".5" stroke-width="1"/>`;
  const order = []; for (let s = 0; s < 9; s++) for (let u = 0; u < 5; u++) { const v = s - u; if (v >= 0 && v < 5) order.push([u, v]); }
  return `<defs>
<radialGradient id="lamplight-sky" cx="50%" cy="42%" r="90%"><stop offset="0" stop-color="#4a2f8a"/><stop offset=".45" stop-color="#1c1248"/><stop offset="1" stop-color="#05030f"/></radialGradient>
<radialGradient id="lamplight-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff6c0" stop-opacity=".95"/><stop offset=".3" stop-color="#ffc94d" stop-opacity=".5"/><stop offset="1" stop-color="#ff9a1c" stop-opacity="0"/></radialGradient>
<radialGradient id="lamplight-floor" gradientUnits="userSpaceOnUse" cx="150" cy="206" r="120"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#ffc040"/><stop offset="1" stop-color="#b8661e"/></radialGradient>
<linearGradient id="lamplight-dark" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2f2466"/><stop offset="1" stop-color="#150f3a"/></linearGradient>
<linearGradient id="lamplight-glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fffbe0"/><stop offset=".5" stop-color="#ffe27a"/><stop offset="1" stop-color="#ff9a2e"/></linearGradient>
<linearGradient id="lamplight-metal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a7ab8"/><stop offset=".35" stop-color="#3d3270"/><stop offset="1" stop-color="#120c2c"/></linearGradient>
<filter id="lamplight-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="11"/></filter>
</defs>
<g id="lamplight-bg">
<rect width="300" height="400" fill="url(#lamplight-sky)"/>
<g stroke="#b9a8ff" stroke-width="1" opacity=".08">${repeat(10, (i) => `<path d="M${P(-6, i * 2 - 6)} L${P(12, i * 2 - 6)} M${P(i * 2 - 6, -6)} L${P(i * 2 - 6, 12)}"/>`)}</g>
${repeat(32, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#efe6ff" opacity="${(rnd() * 0.45 + 0.08).toFixed(2)}"/>`)}
</g>
<g id="lamplight-mid">
<ellipse cx="150" cy="312" rx="130" ry="24" fill="#02010a" opacity=".7" filter="url(#lamplight-blur)"/>
<path d="M${P(0, 5)} L${P(5, 5)} L${P(5, 0)} l0,18 L${P(5, 5, -18)} L${P(0, 5, -18)}Z" fill="#0a0620"/>
<path d="M${P(0, 5)} L${P(5, 5)} l0,18 L${P(0, 5, -18)}Z" fill="#231a58"/>
<path d="${quad(0, 0, 5, 5)}" fill="#0c0828"/>
${order.map(([u, v]) => walls.has(u + "," + v) ? cube(u, v, 20) : `<path d="${quad(u + 0.05, v + 0.05, u + 0.95, v + 0.95)}" fill="url(#lamplight-${lit(u, v) ? "floor" : "dark"})"${lit(u, v) ? ' stroke="#fffbe0" stroke-opacity=".7" stroke-width="1"' : ""}/>`).join("")}
<path d="M${P(0, 5)} L${P(0, 0)} L${P(5, 0)}" fill="none" stroke="#d9ccff" stroke-width="1.4" opacity=".6"/>
<path d="${quad(2, 1, 3, 5)}" fill="#ffe27a" opacity=".3" filter="url(#lamplight-blur)"/><path d="${quad(0, 2, 4, 3)}" fill="#ffe27a" opacity=".3" filter="url(#lamplight-blur)"/>
<circle cx="150" cy="170" r="120" fill="url(#lamplight-halo)" opacity=".75"/>
</g>
<g id="lamplight-hero">
<ellipse cx="152" cy="208" rx="30" ry="12" fill="#3a1a06" opacity=".45"/>
<path d="M150,74 m-20,0 a20,22 0 0 1 40,0" fill="none" stroke="#120c2c" stroke-width="6"/><path d="M150,74 m-20,0 a20,22 0 0 1 40,0" fill="none" stroke="#a898e0" stroke-width="2.4"/>
<path d="M122,186 h56 l6,16 q-34,13 -68,0Z" fill="url(#lamplight-metal)"/>
<path d="M124,106 h52 l5,82 q-31,11 -62,0Z" fill="url(#lamplight-glass)" stroke="#fffbe0" stroke-width="1.4"/>
<ellipse cx="150" cy="152" rx="17" ry="30" fill="#fff" opacity=".9"/><ellipse cx="150" cy="158" rx="9" ry="19" fill="#fff6c0"/>
<path d="M131,112 l-3,70" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/>
<g stroke="#2a2058" stroke-width="3.4" stroke-linecap="round"><path d="M124,106 l-5,82 M176,106 l5,82 M150,106 V192" opacity=".8"/></g>
<path d="M118,108 q32,-13 64,0 l-9,-20 q-23,-8 -46,0Z" fill="url(#lamplight-metal)" stroke="#a898e0" stroke-width="1"/>
<rect x="138" y="74" width="24" height="15" rx="4" fill="url(#lamplight-metal)"/>
<path d="M120,106 q30,-11 60,0" fill="none" stroke="#e6dcff" stroke-width="1.4" opacity=".8"/>
<circle cx="150" cy="150" r="64" fill="url(#lamplight-halo)" opacity=".6"/>
<g stroke="#fff6c0" stroke-linecap="round" stroke-width="2.2">${repeat(12, (i) => { const a = (i * 30 + 15) * Math.PI / 180, r0 = 62, r1 = 72 + (i % 3) * 9; return `<path d="M${(150 + Math.cos(a) * r0).toFixed(1)},${(148 + Math.sin(a) * r0).toFixed(1)} L${(150 + Math.cos(a) * r1).toFixed(1)},${(148 + Math.sin(a) * r1).toFixed(1)}" opacity="${i % 2 ? 0.75 : 0.4}"/>`; })}</g>
${repeat(14, () => `<circle cx="${(40 + rnd() * 220).toFixed(0)}" cy="${(40 + rnd() * 220).toFixed(0)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#fff3b0" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
