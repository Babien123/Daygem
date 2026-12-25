/** Dropout: a four-cone speaker stack in full voice, except one cone that has just gone dark and silent. */
export default ({ rnd, repeat }) => {
  const cones = [[-50, -50, "#ff6ad5", "#8a1470", "m"], [50, -50, "#7df9ff", "#0f6f98", "c"], [-50, 50, "#b79bff", "#4420b0", "v"], [50, 50, null]];
  return `<defs>
<radialGradient id="dropout-sky" cx="40%" cy="40%" r="90%"><stop offset="0" stop-color="#a02a8c"/><stop offset=".45" stop-color="#4a1060"/><stop offset="1" stop-color="#0f0420"/></radialGradient>
<radialGradient id="dropout-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff9be8" stop-opacity=".65"/><stop offset=".55" stop-color="#c040d0" stop-opacity=".18"/><stop offset="1" stop-color="#c040d0" stop-opacity="0"/></radialGradient>
<linearGradient id="dropout-cab" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4b2a6e"/><stop offset=".4" stop-color="#261040"/><stop offset="1" stop-color="#0e0418"/></linearGradient>
<linearGradient id="dropout-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9d6ff"/><stop offset=".4" stop-color="#6a4a8c"/><stop offset="1" stop-color="#1a0a2a"/></linearGradient>
${cones.filter((c) => c[2]).map((c) => `<radialGradient id="dropout-${c[4]}" cx="42%" cy="38%" r="70%"><stop offset="0" stop-color="#fff"/><stop offset=".22" stop-color="${c[2]}"/><stop offset=".7" stop-color="${c[3]}"/><stop offset="1" stop-color="#14051f"/></radialGradient>`).join("")}
<radialGradient id="dropout-off" cx="42%" cy="38%" r="70%"><stop offset="0" stop-color="#3a2a4c"/><stop offset=".7" stop-color="#1a0d28"/><stop offset="1" stop-color="#0a0412"/></radialGradient>
<filter id="dropout-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="dropout-bg">
<rect width="300" height="400" fill="url(#dropout-sky)"/>
<g fill="none" stroke="#ffb0f0">${repeat(7, (i) => `<circle cx="92" cy="122" r="${120 + i * 34}" stroke-width="${i % 2 ? 1 : 1.6}" opacity="${(0.2 - i * 0.024).toFixed(3)}"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#ffe1fb" opacity="${(rnd() * 0.45 + 0.08).toFixed(2)}"/>`)}
</g>
<g id="dropout-mid">
<circle cx="130" cy="160" r="150" fill="url(#dropout-halo)"/>
<ellipse cx="156" cy="318" rx="128" ry="15" fill="#05010c" opacity=".65"/>
<g transform="translate(150 180) rotate(-6)" fill="none" stroke-linecap="round">
${repeat(3, (i) => `<path d="M-118,${-88 + i * 4} a${70 + i * 18},${70 + i * 18} 0 0 1 ${30 - i * 6},-${42 + i * 14}" stroke="#ff9be8" stroke-width="${3 - i * 0.7}" opacity="${0.75 - i * 0.2}"/><path d="M88,-${130 + i * 14} a${70 + i * 18},${70 + i * 18} 0 0 1 ${42 + i * 14},${30 - i * 6}" stroke="#aefcff" stroke-width="${3 - i * 0.7}" opacity="${0.75 - i * 0.2}"/><path d="M-${130 + i * 14},20 a${70 + i * 18},${70 + i * 18} 0 0 0 ${12 + i * 2},${60 + i * 12}" stroke="#cdb8ff" stroke-width="${3 - i * 0.7}" opacity="${0.7 - i * 0.2}"/>`)}
</g>
</g>
<g id="dropout-hero" transform="translate(150 180) rotate(-6)">
<rect x="-108" y="-108" width="216" height="216" rx="22" fill="#05010c" opacity=".5" transform="translate(8 14)"/>
<path d="M108,-86 l16,12 v176 a22,22 0 0 1 -22,22 h-176 l-12,-16 Z" fill="#12051e"/>
<rect x="-108" y="-108" width="216" height="216" rx="22" fill="url(#dropout-cab)" stroke="#7a52a0" stroke-width="1.5"/>
<path d="M-88,-107 h176" stroke="#f0d6ff" stroke-width="1.8" stroke-linecap="round" opacity=".8"/><path d="M-107,-88 v150" stroke="#f0d6ff" stroke-width="1.2" stroke-linecap="round" opacity=".4"/>
${[[-97, -97], [97, -97], [-97, 97], [97, 97], [0, 0]].map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="3.4" fill="#8f76ad"/>`).join("")}
${cones.map((c) => c[2] ? `<circle cx="${c[0]}" cy="${c[1]}" r="46" fill="${c[2]}" opacity=".75" filter="url(#dropout-blur)"/>
<circle cx="${c[0]}" cy="${c[1]}" r="43" fill="url(#dropout-rim)"/><circle cx="${c[0]}" cy="${c[1]}" r="37" fill="url(#dropout-${c[4]})"/>
<g fill="none" stroke="#fff"><circle cx="${c[0]}" cy="${c[1]}" r="29" stroke-width="1.2" opacity=".35"/><circle cx="${c[0]}" cy="${c[1]}" r="21" stroke-width="1.6" opacity=".55"/></g>
<circle cx="${c[0]}" cy="${c[1]}" r="12" fill="#fff"/><circle cx="${c[0] + 2}" cy="${c[1] + 2}" r="9" fill="${c[2]}" opacity=".45"/>
<path d="M${c[0] - 31},${c[1] - 14} a34,34 0 0 1 22,-19" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".9"/>` : `<circle cx="${c[0]}" cy="${c[1]}" r="43" fill="#0c0416"/><circle cx="${c[0]}" cy="${c[1]}" r="37" fill="url(#dropout-off)"/>
<g fill="none" stroke="#6a5880"><circle cx="${c[0]}" cy="${c[1]}" r="29" opacity=".4"/><circle cx="${c[0]}" cy="${c[1]}" r="21" opacity=".5"/></g><circle cx="${c[0]}" cy="${c[1]}" r="12" fill="#2a1c3a"/>
<circle cx="${c[0]}" cy="${c[1]}" r="47" fill="none" stroke="#ffd166" stroke-width="2.6" stroke-dasharray="7 7" stroke-linecap="round"/>
<g fill="none" stroke="#ffd166" stroke-linecap="round" stroke-dasharray="2 7">${repeat(3, (i) => `<path d="M${c[0] + 46 + i * 15},${c[1] + 20 - i * 3} a${60 + i * 16},${60 + i * 16} 0 0 1 -${30 + i * 4},${42 + i * 12}" stroke-width="${2 - i * 0.4}" opacity="${0.6 - i * 0.17}"/>`)}</g>`).join("")}
${repeat(10, () => `<circle cx="${(-130 + rnd() * 260).toFixed(0)}" cy="${(-150 + rnd() * 110).toFixed(0)}" r="${(rnd() * 1.8 + 0.6).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
