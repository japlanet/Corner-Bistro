// The café behind the customers. Rendered softly out of focus by tools/render-art.mjs.

export const bottle = (x: number, y: number, h: number, f: string) =>
  `<path d="M${x} ${y}v-${h * 0.62}c0-8 7-8 7-16v-${h * 0.2}h8v${h * 0.2}c0 8 7 8 7 16v${h * 0.62}z" fill="${f}"/><rect x="${x + 3}" y="${y - h * 0.5}" width="4" height="${h * 0.42}" fill="#fff" opacity=".4"/>`;
export const jar = (x: number, y: number, w: number, h: number, f: string) =>
  `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" rx="5" fill="${f}"/><rect x="${x - 2}" y="${y - h - 9}" width="${w + 4}" height="10" rx="3" fill="#7a4526"/><rect x="${x + 4}" y="${y - h + 5}" width="5" height="${h - 12}" fill="#fff" opacity=".45"/>`;
export const mug = (x: number, y: number, f: string) =>
  `<path d="M${x + 24} ${y - 22}c14-2 14 16 0 14" fill="none" stroke="${f}" stroke-width="5"/><path d="M${x} ${y - 28}h26v20c0 5-3 8-8 8h-10c-5 0-8-3-8-8z" fill="${f}"/><rect x="${x + 4}" y="${y - 24}" width="4" height="16" fill="#fff" opacity=".5"/>`;
const shelf = (x: number, y: number, w: number) =>
  `<rect x="${x}" y="${y}" width="${w}" height="11" rx="2" fill="#8a5028"/><rect x="${x}" y="${y}" width="${w}" height="4" rx="2" fill="#c07f45"/><rect x="${x + 6}" y="${y + 11}" width="${w - 12}" height="8" fill="#5a2c12" opacity=".25"/>`;
export const lamp = (x: number, y: number) =>
  `<circle cx="${x}" cy="${y + 40}" r="150" fill="url(#glow)"/><path d="M${x} -10V${y}" stroke="#4a2a1a" stroke-width="4"/><path d="M${x - 40} ${y + 36}c2-24 16-38 40-38s38 14 40 38z" fill="url(#shade)"/><ellipse cx="${x}" cy="${y + 37}" rx="38" ry="8" fill="#fff3c4"/>`;
export const leafy = (x: number, y: number) =>
  Array.from({ length: 11 }, (_, i) => `<ellipse cx="${x}" cy="${y - 46}" rx="12" ry="44" fill="${["#4f9a4a", "#6cb255", "#3f8443"][i % 3]}" transform="rotate(${(i - 5) * 21} ${x} ${y})"/>`).join("") + `<path d="M${x - 34} ${y - 8}h68l-9 56h-50z" fill="#d9764a"/><rect x="${x - 38}" y="${y - 14}" width="76" height="14" rx="4" fill="#eb8d5e"/>`;
const bokeh = [[430, 150, 26, "#ffe9a8"], [520, 120, 18, "#fff"], [600, 175, 30, "#ffd98a"], [690, 135, 20, "#fff6d8"], [760, 170, 24, "#ffe9a8"], [560, 220, 16, "#fff"]]
  .map(([x, y, r, f]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" opacity=".45"/>`).join("");

export const SCENE = { width: 1200, height: 480 };
export const scene = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="480" viewBox="0 0 1200 480"><defs>
<linearGradient id="wall" x2="0" y2="1"><stop offset="0" stop-color="#e2a860"/><stop offset="1" stop-color="#f8dba8"/></linearGradient>
<linearGradient id="sky" x2="0" y2="1"><stop offset="0" stop-color="#8fd0e6"/><stop offset="1" stop-color="#fdf0c8"/></linearGradient>
<linearGradient id="panel" x2="0" y2="1"><stop offset="0" stop-color="#3f9094"/><stop offset="1" stop-color="#25666b"/></linearGradient>
<linearGradient id="shade" x2="0" y2="1"><stop offset="0" stop-color="#c9433d"/><stop offset="1" stop-color="#ef7358"/></linearGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#fff2b8" stop-opacity=".85"/><stop offset="1" stop-color="#fff2b8" stop-opacity="0"/></radialGradient>
<filter id="soft" x="-3%" y="-3%" width="106%" height="106%"><feGaussianBlur stdDeviation="2.4"/></filter>
<filter id="far"><feGaussianBlur stdDeviation="5"/></filter></defs>
<g filter="url(#soft)"><rect x="-20" y="-20" width="1240" height="520" fill="url(#wall)"/>
<g><rect x="376" y="36" width="448" height="300" rx="14" fill="#7a4526"/><svg x="390" y="50" width="420" height="272" viewBox="390 50 420 272"><rect x="390" y="50" width="420" height="272" fill="url(#sky)"/>
<g filter="url(#far)"><rect x="390" y="150" width="90" height="180" fill="#e59a72"/><rect x="480" y="116" width="96" height="220" fill="#f3c98a"/><rect x="576" y="160" width="84" height="170" fill="#9fc3b4"/><rect x="660" y="126" width="80" height="200" fill="#e8b07c"/><rect x="740" y="150" width="80" height="180" fill="#cf8468"/><circle cx="450" cy="262" r="46" fill="#7dbb62"/><circle cx="640" cy="276" r="50" fill="#69ab58"/><circle cx="770" cy="262" r="44" fill="#86c268"/>${bokeh}</g></svg>
<path d="M530 50v272M670 50v272M390 130h420" stroke="#8a5028" stroke-width="10"/><rect x="362" y="326" width="476" height="18" rx="4" fill="#a4683a"/></g>
<path d="M352 24h496v44q-31 26-62 0-31 26-62 0-31 26-62 0-31 26-62 0-31 26-62 0-31 26-62 0-31 26-62 0-31 26-62 0z" fill="#c9433d"/><path d="M414 24h62v44q-31 26-62 0zM538 24h62v44q-31 26-62 0zM662 24h62v44q-31 26-62 0zM786 24h62v44q-31 26-62 0z" fill="#fff0d2"/>
${shelf(30, 178, 290)}${bottle(46, 178, 84, "#4f9a6a")}${bottle(78, 178, 72, "#c98a2c")}${bottle(110, 178, 90, "#a83a3a")}${jar(150, 178, 40, 50, "#f0c14d")}${jar(202, 178, 40, 44, "#8a5233")}${mug(258, 178, "#fff")}
${shelf(30, 294, 290)}${mug(48, 294, "#ef8f5a")}${mug(100, 294, "#fff")}${mug(152, 294, "#5fb0b4")}${jar(212, 294, 44, 54, "#e4705d")}${jar(268, 294, 38, 46, "#f6dfae")}
<rect x="890" y="74" width="190" height="236" rx="10" fill="#8a5028"/><rect x="902" y="86" width="166" height="212" rx="5" fill="#2f4a45"/><g stroke="#f4ecd8" stroke-width="5" stroke-linecap="round" fill="none" opacity=".85"><path d="M940 116h90M924 156h70M1018 156h30M924 186h58M1018 186h30M924 216h74M1018 216h30"/><path d="M962 252h44c0 20-8 30-22 30s-22-10-22-30zM1006 258c14 0 12 16-3 16"/></g>
${leafy(1140, 326)}
<rect x="-20" y="344" width="1240" height="160" fill="url(#panel)"/><rect x="-20" y="338" width="1240" height="14" fill="#5aa9ab"/>${Array.from({ length: 13 }, (_, i) => `<rect x="${i * 96 - 10}" y="370" width="76" height="130" rx="4" fill="none" stroke="#1d5559" stroke-width="5"/>`).join("")}
${lamp(230, 26)}${lamp(600, 14)}${lamp(1000, 26)}</g></svg>`;
