/** Zoom Out: a real stretch of Norway's fjord coast in purple, viewfinder frames pulling back from the close-up. */
const NO = "M52700 7299l-64 6-58 21-95 83 10 24-38 47 52 68-20 19 12 47-2 31 46 73 1 28-17 108 96 43 65 46-7 32-21 40-85 14 7 27 60 86 9 23-11 36-1 50-38 35-24 14-49 12-17 42-30 27 33 76-12 70-12 24-21 8-16-4-27-50-115-21-46-52-18-95-11 17 9 28-35 17 16 36-3 25-48 69-22-5-24 16-25 2-11-17-37-24-17 2 33 26-8 10-72 29 19 13-14 16-18 2-12 16-51 27-69 58-526 0-20-8-17-14-59-24-27-25-16-27 6-64 11-10 53 14 53 23 24-19 31-15-10-4-46 17-47-28 0-9 12-10 4-13-7-12 2-17 96-63-29 3-91 46-59 16-19 23-22 9-41 1-9-16 9-58 23-48 21-3 14-15 64 14 19-19 27-3 46-18-80 5-16-3-7-14 69-55 13-37 42-30 35-14 12 12-7 52 38-67 13-8 34-7 10-8-135 23-40 18-50 49-6 20-15 11-22 4-28 26-12 21-72 47-8-7-1-42 20-37-10-16 7-11 61 4 40-13-7-8-51 0-28-12-23-26-11-34 6-10 78-35 20-16-12-1-28 19-43 12-27-17-15-17-10-38-2-44 18-8 40 6 46-2 99-15 91 8 40-13 34-2 42 22 4 15 12 10 8-3-10-31 104-21 12-8-42-3-13-19 20-29-2-4-22 15-10 22 5 17-4 8-69 5-60-11-10-6 2-12-6-3-20 33-23 6-63-9-158 15-46-20-19-15-8-31 2-14 53-5 16-7-36-14-15-19-22-6-15-16-4-24 3-17 11-5 101 1 115 27 93-5 54-16-10-4-59 9-55 0-137-23-43 3-23-5-14-17 8-32 20-7 25 9 25-21 10-17 76-25 37 16 101-14 22-15-113 14-4-9 23-17 7-15 16-7 125-4 67 6 44 14 40-10-34-5 1-15 54-12 60-2-11-10-130 14-35-9-94 12-10-5 39-49 91-22 36-18 59-3 50 5 24 23 88 35-4-8-81-48-16-19 3-17 17-12 63-6 11-7 0-11-10-8-43-5-6-12 7-9 35-15 54-10 60 12 5 6-15 16 2 8 15 1 32-26 75-12 51 33 11 20 9 1 12-10 21-5 116-2-20-22 10-15 127-42-15-16-27-6 55-24-7-4-25-6-45 14-32 15 29 18-21 17-117 46-56 14-28-2-35-42-35 5-6-6 8-21 17-16 31-12 26-38 44-22 61-54 56-21 508 0zM51038 8008l-33 1 4-23 7-4 12-2 12 13zM51073 8201l2 29-20-2-9-11-7-42 12-10 13 16zM51726 7393l-38-5 85-20 4-6 16 7 2 10-5 5zM51657 7469l-44-3-19-14 55-14 14 10 1 15z";
const SE = "M52455 8700l-19-9-18 3 2-28-22-100-16-31 2-15 6-9 21-2 21 13 21 33 16 4 21-8 12-24 12-70-33-76 30-27 17-42 49-12 24-14 38-35 1-50 11-36-9-23-60-86-7-27 85-14 21-40 7-32-65-46-96-43 17-108-1-28-46-73 2-31-12-47 20-19-52-68 38-47-10-24 90-79 63-25 43-6 21 0 0 1401z";
export default ({ rnd, repeat }) => {
  const cx = 150, cy = 184, T = "translate(-14172.6 -2034.1) scale(.28)";
  const fr = (hw, hh, c) => { const l = hw * 0.3, L = cx - hw, R = cx + hw, U = cy - hh, B = cy + hh; return `M${L},${U + l} V${U + c} Q${L},${U} ${L + c},${U} H${L + l} M${R - l},${U} H${R - c} Q${R},${U} ${R},${U + c} V${U + l} M${R},${B - l} V${B - c} Q${R},${B} ${R - c},${B} H${R - l} M${L + l},${B} H${L + c} Q${L},${B} ${L},${B - c} V${B - l}`; };
  const F = [[45, 60], [84, 112], [124, 165]];
  return `<defs>
<path id="zoomout-no" d="${NO}"/>
<clipPath id="zoomout-clip"><rect x="${cx - 45}" y="${cy - 60}" width="90" height="120" rx="8"/></clipPath>
<radialGradient id="zoomout-sea" cx="30%" cy="42%" r="95%"><stop offset="0" stop-color="#16607a"/><stop offset=".5" stop-color="#0a2c4c"/><stop offset="1" stop-color="#030a1c"/></radialGradient>
<linearGradient id="zoomout-land" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5a45c0"/><stop offset=".6" stop-color="#33217c"/><stop offset="1" stop-color="#1c1150"/></linearGradient>
<linearGradient id="zoomout-lit" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e3d0ff"/><stop offset=".4" stop-color="#a877ff"/><stop offset="1" stop-color="#6a2fe0"/></linearGradient>
<radialGradient id="zoomout-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#d9c2ff" stop-opacity=".7"/><stop offset=".5" stop-color="#9a6bff" stop-opacity=".25"/><stop offset="1" stop-color="#9a6bff" stop-opacity="0"/></radialGradient>
<filter id="zoomout-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="zoomout-bg">
<rect width="300" height="400" fill="url(#zoomout-sea)"/>
<g stroke="#a9ecff" stroke-width="1" opacity=".08">${repeat(8, (i) => `<path d="M${i * 40 + 18},0 V400"/>`)}${repeat(10, (i) => `<path d="M0,${i * 40 + 24} H300"/>`)}</g>
<g transform="${T}" fill="none" stroke="#8fdcff" stroke-linejoin="round"><use href="#zoomout-no" stroke-width="150" opacity=".07"/><use href="#zoomout-no" stroke-width="80" opacity=".09"/><use href="#zoomout-no" stroke-width="34" opacity=".12"/></g>
${repeat(22, () => `<circle cx="${(rnd() * 190).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.1 + 0.3).toFixed(1)}" fill="#dff6ff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="zoomout-mid">
<g transform="${T}"><use href="#zoomout-no" fill="#020716" opacity=".55" transform="translate(18 34)"/>
<path d="${SE}" fill="#1b2740" stroke="#3a4a6b" stroke-width="5"/>
<use href="#zoomout-no" fill="#1a0f4a" stroke="#1a0f4a" stroke-width="6" stroke-linejoin="round" transform="translate(0 14)"/>
<use href="#zoomout-no" fill="url(#zoomout-land)" stroke="#a48cff" stroke-width="5" stroke-linejoin="round"/></g>
<g stroke="#cdbcff" stroke-width="1" opacity=".1">${repeat(16, (i) => `<path d="M${90 + i * 22},400 L${250 + i * 22},0"/>`)}</g>
<circle cx="${cx}" cy="${cy}" r="120" fill="url(#zoomout-halo)"/>
</g>
<g id="zoomout-hero">
<rect x="${cx - 49}" y="${cy - 60}" width="98" height="128" rx="10" fill="#02040f" opacity=".5" filter="url(#zoomout-blur)"/>
<g clip-path="url(#zoomout-clip)"><rect x="${cx - 45}" y="${cy - 60}" width="90" height="120" fill="#12a0b8"/>
<g transform="${T}"><use href="#zoomout-no" fill="none" stroke="#bff2ff" stroke-width="40" stroke-linejoin="round" opacity=".25"/><use href="#zoomout-no" fill="#3a1a8a" transform="translate(0 12)"/><use href="#zoomout-no" fill="url(#zoomout-lit)" stroke="#fff" stroke-width="6" stroke-linejoin="round"/></g>
<path d="M${cx - 45},${cy - 60} h62 l-50,120 h-12z" fill="#fff" opacity=".12"/></g>
<rect x="${cx - 45}" y="${cy - 60}" width="90" height="120" rx="8" fill="none" stroke="#fff" stroke-width="2.6"/>
<rect x="${cx - 49}" y="${cy - 64}" width="98" height="128" rx="11" fill="none" stroke="#c9a8ff" stroke-width="5" opacity=".3"/>
<g fill="none" stroke-linecap="round">
${F.slice(1).map(([w, h], i) => `<path d="${fr(w, h, 10)}" stroke="#b48cff" stroke-width="${7 - i * 2}" opacity="${0.25 - i * 0.08}"/><path d="${fr(w, h, 10)}" stroke="#f1e6ff" stroke-width="${2.8 - i * 0.6}" opacity="${0.95 - i * 0.3}"/>`).join("")}
<g stroke="#f1e6ff" stroke-width="1.4" stroke-dasharray="2 6" opacity=".7">${[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => `<path d="M${cx + a * 49},${cy + b * 64} L${cx + a * 121},${cy + b * 161}"/>`).join("")}</g>
</g>
<g fill="#fff">${[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => `<circle cx="${cx + a * 45}" cy="${cy + b * 60}" r="3.4"/>`).join("")}</g>
<g stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".9"><path d="M${cx - 9},${cy} h18 M${cx},${cy - 9} v18"/></g>
${repeat(10, () => `<circle cx="${(cx + (rnd() - 0.5) * 230).toFixed(0)}" cy="${(cy + (rnd() - 0.5) * 300).toFixed(0)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#f1e6ff" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
