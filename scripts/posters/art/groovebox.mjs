/** Groovebox: a drum machine with three rows of eight steps, pads lit in the pattern and the playhead sweeping through. */
export default ({ rnd, repeat }) => {
  const rows = [["#ffd166", "#b46a12", [0, 2, 4, 6, 7]], ["#7df9ff", "#0f7f9c", [2, 6]], ["#ff6ad5", "#9c1680", [0, 3, 5]]];
  const cx = (k) => -111 + k * 28.4 + (k > 3 ? 4 : 0), ph = 5;
  return `<defs>
<radialGradient id="groovebox-sky" cx="50%" cy="46%" r="88%"><stop offset="0" stop-color="#16a0a8"/><stop offset=".45" stop-color="#0c3f66"/><stop offset="1" stop-color="#050a24"/></radialGradient>
<radialGradient id="groovebox-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#9ffcff" stop-opacity=".6"/><stop offset=".55" stop-color="#3fd0e0" stop-opacity=".16"/><stop offset="1" stop-color="#3fd0e0" stop-opacity="0"/></radialGradient>
<linearGradient id="groovebox-box" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3c2a78"/><stop offset=".45" stop-color="#1d1248"/><stop offset="1" stop-color="#0a0620"/></linearGradient>
<linearGradient id="groovebox-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
${rows.map((r, i) => `<linearGradient id="groovebox-r${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="${r[0]}"/><stop offset="1" stop-color="${r[1]}"/></linearGradient>`).join("")}
<radialGradient id="groovebox-knob" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#f3eaff"/><stop offset=".5" stop-color="#8f7ad8"/><stop offset="1" stop-color="#2a1c66"/></radialGradient>
</defs>
<g id="groovebox-bg">
<rect width="300" height="400" fill="url(#groovebox-sky)"/>
<g stroke="#9ffcff" stroke-width="1" transform="rotate(-9 150 200)">${repeat(16, (i) => `<path d="M${-60 + i * 28.4},-40 v480" opacity="${i % 4 ? 0.06 : 0.14}"/>`)}${repeat(12, (i) => `<path d="M-60,${i * 38} h420" opacity=".06"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#dffeff" opacity="${(rnd() * 0.45 + 0.08).toFixed(2)}"/>`)}
</g>
<g id="groovebox-mid">
<circle cx="150" cy="180" r="150" fill="url(#groovebox-halo)"/>
<ellipse cx="156" cy="318" rx="132" ry="15" fill="#02040f" opacity=".65"/>
<g transform="translate(150 184) rotate(-9)"><rect x="${cx(ph) - 9}" y="-200" width="42" height="420" fill="url(#groovebox-beam)" opacity=".55"/></g>
</g>
<g id="groovebox-hero" transform="translate(150 184) rotate(-9)">
<rect x="-128" y="-104" width="256" height="208" rx="20" fill="#02040f" opacity=".5" transform="translate(8 14)"/>
<path d="M128,-84 l14,12 v170 a20,20 0 0 1 -20,20 h-218 l-12,-14 Z" fill="#0a0620"/>
<rect x="-128" y="-104" width="256" height="208" rx="20" fill="url(#groovebox-box)" stroke="#7a68d0" stroke-width="1.5"/>
<path d="M-110,-103 h220" stroke="#e6deff" stroke-width="1.8" stroke-linecap="round" opacity=".85"/><path d="M-127,-86 v150" stroke="#e6deff" stroke-width="1.2" stroke-linecap="round" opacity=".4"/>
<rect x="-112" y="-90" width="96" height="36" rx="8" fill="#04121c" stroke="#2fd0e0" stroke-opacity=".6" stroke-width="1.2"/>
<g fill="#7df9ff">${repeat(14, (i) => { const h = 4 + ((i * 7) % 11) * 2; return `<rect x="${-105 + i * 6.1}" y="${-72 - h / 2}" width="3.4" height="${h}" rx="1.5" opacity="${i < 9 ? 0.95 : 0.3}"/>`; })}</g>
${[20, 62, 104].map((x, i) => `<circle cx="${x + 2}" cy="-69" r="15" fill="#05020f" opacity=".5"/><circle cx="${x}" cy="-72" r="15" fill="url(#groovebox-knob)"/><path d="M${x},-72 l${[-7, 4, 9][i]},-10" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`).join("")}
<rect x="${cx(ph) - 4}" y="-46" width="32" height="140" rx="9" fill="#fff" opacity=".16"/>
<g stroke-width="1">${rows.map((r, j) => repeat(8, (k) => { const on = r[2].includes(k), x = cx(k).toFixed(0), y = -40 + j * 44, hot = on && k === ph; return on ? `<rect x="${x - 5}" y="${y - 5}" width="34" height="46" rx="11" fill="${r[0]}" opacity="${hot ? 0.5 : 0.25}"/><rect x="${x}" y="${y + 3}" width="24" height="36" rx="6" fill="${r[1]}"/><rect x="${x}" y="${y}" width="24" height="36" rx="6" fill="${hot ? "#fff" : `url(#groovebox-r${j})`}" stroke="#fff"/><path d="M${+x + 5},${y + 5} h14" stroke="#fff" stroke-width="2" stroke-linecap="round"/>` : `<rect x="${x}" y="${y}" width="24" height="36" rx="6" fill="${k % 2 ? "#221650" : "#2c1e62"}" stroke="#4a3a90"/>`; })).join("")}</g>
<g stroke="#fff" stroke-linecap="round" stroke-width="2.4">${repeat(8, (i) => { const a = (i * Math.PI) / 4 + 0.3, x = cx(ph) + 12, y = 66; return `<path d="M${(x + Math.cos(a) * 25).toFixed(1)},${(y + Math.sin(a) * 29).toFixed(1)} L${(x + Math.cos(a) * (33 + (i % 2) * 6)).toFixed(1)},${(y + Math.sin(a) * (37 + (i % 2) * 6)).toFixed(1)}" opacity="${i % 2 ? 0.9 : 0.55}"/>`; })}</g>
</g>`;
};
