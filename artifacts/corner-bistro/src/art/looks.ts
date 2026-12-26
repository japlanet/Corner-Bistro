// Other looks for the café, bought in the shop. Each is a whole scene the size of the one in scene.ts,
// painted the same way: soft, warm, and with a counter from y 338 down.
import { bottle, jar, lamp, leafy, mug } from "./scene.ts";

const n = (v: number) => Math.round(v * 10) / 10;
const many = (count: number, draw: (i: number) => string) => Array.from({ length: count }, (_, i) => draw(i)).join("");
/** A repeatable stream of numbers from 0 to 1, so a scene is the same every time. */
const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const rect = (x: number, y: number, w: number, h: number, f: string, more = "") => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${f}" ${more}/>`;
const dot = (x: number, y: number, r: number, f: string, more = "") => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f}" ${more}/>`;
const oval = (x: number, y: number, rx: number, ry: number, f: string, more = "") => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${f}" ${more}/>`;
const path = (d: string, f: string, more = "") => `<path d="${d}" fill="${f}" ${more}/>`;
const line = (d: string, s: string, w: number, more = "") => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" ${more}/>`;
const fade = (id: string, ...stops: string[]) => `<linearGradient id="${id}" x2="0" y2="1">${stops.map((c, i) => `<stop offset="${n(i / (stops.length - 1))}" stop-color="${c}"/>`).join("")}</linearGradient>`;
const halo = (id: string, c: string, o: number) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${o}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;

/** Leaves scattered over an oval, dark at the back and light at the front. */
const leaves = (x: number, y: number, w: number, h: number, count: number, size: number, greens: string[], seed: number) => {
  const d = dice(seed);
  return many(count, i => {
    const a = d() * 6.283, far = Math.sqrt(d()), lx = x + Math.cos(a) * far * w, ly = y + Math.sin(a) * far * h;
    return oval(lx, ly, size, size * 0.52, greens[Math.min(greens.length - 1, Math.floor((i / count) * greens.length))], `transform="rotate(${Math.round(d() * 180)} ${n(lx)} ${n(ly)})"`);
  });
};
const blooms = (x: number, y: number, w: number, h: number, count: number, size: number, colours: string[], seed: number) => {
  const d = dice(seed);
  return many(count, i => {
    const bx = x + (d() * 2 - 1) * w, by = y + (d() * 2 - 1) * h, r = size * (0.75 + d() * 0.5);
    return dot(bx, by, r, colours[i % colours.length]) + dot(bx - r * 0.2, by - r * 0.25, r * 0.45, "#fff", `opacity=".45"`);
  });
};
/** Things hung along a sagging string. */
const strung = (x1: number, y1: number, x2: number, y2: number, sag: number, count: number, cord: string, draw: (x: number, y: number, i: number) => string) =>
  line(`M${x1} ${y1}Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + sag * 2} ${x2} ${y2}`, cord, 3) +
  many(count, i => { const t = (i + 0.5) / count; return draw(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + sag * 4 * t * (1 - t), i); });
const awning = (x: number, y: number, w: number, h: number, count: number, colours: string[]) =>
  many(count, i => { const s = w / count; return path(`M${n(x + i * s)} ${y}h${n(s + 0.5)}v${h}q${n(-s / 2)} ${n(s * 0.42)} ${n(-s)} 0z`, colours[i % colours.length]); });
const pot = (x: number, y: number, w: number, h: number, f: string, rim: string) =>
  path(`M${x - w / 2} ${y - h}h${w}l${-w * 0.14} ${h}h${-w * 0.72}z`, f) + rect(x - w / 2 - 4, y - h - 6, w + 8, 14, rim, `rx="4"`) + rect(x - w * 0.34, y - h + 12, 6, h - 20, "#fff", `opacity=".22"`);
const plank = (x: number, y: number, w: number, top: string, body: string) =>
  rect(x, y, w, 11, body, `rx="2"`) + rect(x, y, w, 4, top, `rx="2"`) + rect(x + 6, y + 11, w - 12, 8, "#1a1420", `opacity=".16"`);
const counter = (edge: string, panel: string) =>
  rect(-20, 344, 1240, 160, "url(#panel)") + rect(-20, 354, 1240, 14, "#000", `opacity=".13"`) + rect(-20, 336, 1240, 18, edge) + rect(-20, 336, 1240, 5, "#fff", `opacity=".35"`) + many(13, i => rect(i * 96 - 10, 376, 76, 130, "none", `rx="4" stroke="${panel}" stroke-width="5"`));

const page = (defs: string, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="480" viewBox="0 0 1200 480"><defs>${defs}
<filter id="soft" x="-3%" y="-3%" width="106%" height="106%"><feGaussianBlur stdDeviation="2.2"/></filter>
<filter id="far" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5"/></filter></defs>
<g filter="url(#soft)">${body}</g></svg>`;

// -- garden: a sunny terrace under a pergola --
const LEAF = ["#4c8f45", "#64aa4e", "#86c45f", "#a9da77"];
const parasol = (x: number, top: number, w: number, h: number, colours: string[]) => {
  const parts = 8, y = top + h, bend = (px: number) => `${n(x + (px - x) * 0.74)} ${n(top + h * 0.26)}`;
  return rect(x - 5, top, 10, 338 - top, "#b98350") + rect(x - 5, top, 4, 338 - top, "#dcae78") +
    many(parts, i => { const a = x - w + (i * 2 * w) / parts, b = a + (2 * w) / parts; return path(`M${x} ${top}Q${bend(a)} ${n(a)} ${y}Q${n((a + b) / 2)} ${y + 20} ${n(b)} ${y}Q${bend(b)} ${x} ${top}z`, colours[i % 2]); }) +
    path(`M${x} ${top}Q${bend(x + w)} ${x + w} ${y}q-22 18-45 0Q${n(x + w * 0.5)} ${n(top + h * 0.4)} ${x} ${top}z`, "#8a2f1c", `opacity=".14"`) + dot(x, top - 4, 8, "#dcae78");
};
const wisteria = (x: number, y: number, long: number, seed: number) => {
  const d = dice(seed);
  return many(16, i => { const t = i / 16; return dot(x + (d() * 2 - 1) * 15 * (1 - t), y + t * long, 9.5 - t * 4.5, ["#a98be0", "#c3a8f0", "#dccbfa"][i % 3]); });
};
const lavender = (x: number, y: number) =>
  many(13, i => { const a = (i - 6) * 0.13, long = 74 - Math.abs(i - 6) * 3 + (i % 2) * 12, at = (t: number) => [x + (i - 6) * 3 + Math.sin(a) * long * t, y - Math.cos(a) * long * t]; const [tx, ty] = at(1);
    return line(`M${x + (i - 6) * 3} ${y}L${n(tx)} ${n(ty)}`, "#6fa45e", 4) + many(5, k => { const [bx, by] = at(0.58 + k * 0.12); return dot(bx, by, 6.5 - k * 0.8, ["#8d74cf", "#a88be2", "#c4adf3"][(i + k) % 3]); }); }) + leaves(x, y - 14, 34, 14, 26, 9, ["#5f9a5a", "#86b878"], 77);
const chair = (x: number) =>
  line(`M${x - 26} 338V240q0-18 18-18h16q18 0 18 18v98M${x - 10} 224v62M${x + 10} 224v62M${x - 26} 252h52`, "#4f9486", 6) + rect(x - 32, 284, 64, 13, "#f0745a", `rx="6"`) + rect(x - 32, 284, 64, 5, "#ff9c82", `rx="2.5"`);
const garden = page(
  fade("sky", "#86cdec", "#c9eaf0", "#fff3cd") + fade("panel", "#f0c873", "#cf9443") + fade("lawn", "#a9d676", "#7fba5c") + halo("sun", "#fff6c2", 0.95),
  rect(-20, -20, 1240, 520, "url(#sky)") + dot(480, 90, 260, "url(#sun)") +
  `<g filter="url(#far)">${oval(200, 300, 330, 110, "#b9dc93")}${oval(620, 310, 380, 96, "#c9e4a0")}${oval(1040, 300, 330, 120, "#aed689")}
  ${rect(486, 190, 96, 66, "#fbeccb")}${path("M474 194l60-38 60 38z", "#e08a5f")}${rect(506, 212, 16, 20, "#8fb7c0")}${rect(546, 212, 16, 20, "#8fb7c0")}
  ${many(4, i => oval([420, 448, 616, 1000][i], [212, 224, 218, 200][i], 15, [62, 48, 54, 66][i], "#79b06a"))}
  ${rect(-20, 256, 1240, 100, "url(#lawn)")}${many(15, i => dot(i * 88 - 10, 292 + (i % 3) * 8, 44, ["#7dbb5f", "#93cb6c", "#6fae58"][i % 3]))}${blooms(600, 292, 620, 26, 46, 9, ["#f7a8b8", "#fff", "#ffd86b", "#f28a7c"], 41)}</g>` +
  // trellis and climbing roses
  `<g stroke="#fff8e6" stroke-width="7" opacity=".95">${many(6, i => `<path d="M${22 + i * 34} 60v280"/>`)}${many(6, i => `<path d="M10 ${92 + i * 44}h194"/>`)}</g>` +
  leaves(60, 200, 66, 140, 90, 17, LEAF, 7) + leaves(150, 270, 60, 70, 50, 16, LEAF, 17) + blooms(70, 200, 52, 118, 17, 12, ["#f27f8e", "#ffb3bd", "#fff0ee"], 23) + blooms(155, 280, 40, 42, 7, 11, ["#f27f8e", "#ffb3bd"], 29) +
  // lemon tree
  rect(334, 226, 12, 70, "#a87848") + leaves(340, 190, 58, 52, 80, 15, LEAF, 11) + many(8, i => oval(340 + [-36, -8, 26, 42, -26, 8, 34, -46][i], 190 + [-14, -34, -20, 8, 20, 6, 30, 6][i], 9, 11, "#ffd84a")) + pot(340, 340, 78, 56, "#d9764a", "#eb8d5e") +
  // parasol, table and chairs
  parasol(770, 84, 176, 78, ["#f0745a", "#fff4dc"]) + rect(676, 280, 188, 10, "#fffaf0", `rx="5"`) + rect(676, 287, 188, 5, "#d9c7a0", `rx="2"`) +
  pot(716, 280, 26, 20, "#5fa9b8", "#82c4cf") + leaves(716, 244, 18, 14, 14, 8, LEAF, 3) + blooms(716, 242, 14, 10, 6, 7, ["#fff", "#ffd86b"], 5) + mug(810, 280, "#fff") +
  chair(640) + chair(900) +
  // pots on the right
  leafy(1140, 300) + lavender(1040, 282) + pot(1040, 340, 74, 58, "#e6a06a", "#f3b985") +
  // pergola
  rect(222, 40, 22, 300, "#e9c792") + rect(222, 40, 8, 300, "#fbe4ba") + rect(962, 40, 22, 300, "#e9c792") + rect(962, 40, 8, 300, "#fbe4ba") +
  many(16, i => rect(i * 80 - 14, 4, 20, 46, "#d9b27a")) + rect(-20, 34, 1240, 22, "#e9c792") + rect(-20, 34, 1240, 7, "#fbe4ba") +
  many(12, i => leaves(i * 108 + 10, 48 + (i % 3) * 6, 62, 24, 26, 16, LEAF, 60 + i)) + many(11, i => wisteria([40, 130, 205, 290, 400, 470, 590, 650, 950, 1060, 1150][i], 62, [70, 54, 84, 62, 78, 52, 70, 48, 84, 66, 80][i], 80 + i)) +
  leaves(233, 130, 18, 80, 34, 13, LEAF, 91) + leaves(973, 130, 18, 90, 36, 13, LEAF, 93) +
  counter("#fff3d6", "#b87c34"));

// -- seaside: a harbour café with its doors open to the sea --
const boat = (x: number, y: number, s: number, hull: string, sail: string, jib: string) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${rect(-2, -104, 5, 104, "#8d6a4a")}${path("M6-102Q58-50 60-14H6z", sail)}${path("M-6-90Q-34-46-44-14H-6z", jib)}${path("M-58-6H72Q60 22 44 24H-34Q-52 20-58-6z", hull)}${rect(-56, -6, 126, 6, "#fff")}${oval(6, 32, 62, 5, "#fff", `opacity=".5"`)}</g>`;
const plate = (x: number, y: number, r: number, c: string) => dot(x, y, r, "#fff") + dot(x, y, r * 0.8, "none", `stroke="${c}" stroke-width="5"`) + dot(x, y, r * 0.36, c, `opacity=".55"`);
const door = (x: number, dir: number) => {
  const X = (v: number) => x + v * dir;
  return path(`M${X(0)} 56L${X(72)} 34V338L${X(0)} 338z`, "#3f86bd") + path(`M${X(12)} 72L${X(60)} 58V162H${X(12)}zM${X(12)} 174H${X(60)}V262H${X(12)}z`, "#c9ebf3") + path(`M${X(12)} 130L${X(60)} 84V120L${X(12)} 162z`, "#fff", `opacity=".6"`) + path(`M${X(12)} 276H${X(60)}V326H${X(12)}z`, "#3576aa") + dot(X(8), 226, 5, "#f4d27a");
};
const seaside = page(
  fade("sky", "#6fc3ea", "#bfe6f2", "#fff4dc") + fade("sea", "#3b9cc8", "#5cbcd0", "#9fe0d8") + fade("panel", "#3f79ae", "#25507f") + fade("wall", "#dfeef3", "#fbfaf2") + halo("sun", "#fffbe0", 0.9) + fade("shade", "#2f6ea6", "#4f97c9") + halo("glow", "#fff6cf", 0.55),
  rect(-20, -20, 1240, 520, "url(#wall)") + many(11, i => rect(-20, i * 32 + 4, 1240, 3, "#bcd3dc")) +
  `<svg x="330" y="40" width="540" height="300" viewBox="330 40 540 300">${rect(330, 40, 540, 300, "url(#sky)")}${dot(520, 90, 170, "url(#sun)")}
  <g filter="url(#far)">${oval(420, 104, 60, 14, "#fff", `opacity=".8"`)}${oval(690, 124, 74, 15, "#fff", `opacity=".8"`)}${path("M640 204q60-44 130-40t130 40z", "#a5c79a")}${path("M320 204q50-30 100-26t80 26z", "#b7d1ae")}</g>
  ${rect(330, 200, 540, 140, "url(#sea)")}${many(18, i => rect(340 + ((i * 137) % 500), 210 + i * 5.4, 26 + (i % 4) * 14, 3, "#fff", `opacity=".42" rx="1.5"`))}
  ${path("M764 200l7-88h26l7 88z", "#fff")}${path("M768 172l2-24h28l2 24zM766.500 200l1-12h33l1 12z", "#e8644e")}${rect(769, 96, 30, 17, "#ffe9a0")}${path("M765 97l19-20 19 20z", "#e8644e")}${oval(790, 204, 58, 12, "#93a58c")}
  ${boat(462, 222, 0.86, "#e8644e", "#fff", "#ffe2b0")}${boat(640, 246, 1.05, "#2f6ea6", "#fffaf0", "#9fd3ea")}
  ${rect(330, 292, 540, 50, "#d8b98c")}${many(6, i => rect(330, 300 + i * 9, 540, 2, "#b7925f", `opacity=".6"`))}${many(6, i => rect(352 + i * 98, 258, 12, 42, "#b58c5c") + oval(358 + i * 98, 258, 8, 4, "#e6cba0"))}${many(5, i => line(`M${358 + i * 98} 268q49 28 98 0`, "#f4e6c8", 4))}</svg>` +
  rect(320, 30, 12, 310, "#fff") + rect(868, 30, 12, 310, "#fff") + door(322, -1) + door(878, 1) +
  // left: lifebuoy over a shelf of blue china
  dot(122, 158, 45, "none", `stroke="#fff" stroke-width="25"`) + dot(122, 158, 45, "none", `stroke="#ea6550" stroke-width="25" stroke-dasharray="35.300 35.300"`) + dot(122, 158, 59, "none", `stroke="#d8c29a" stroke-width="4"`) +
  plank(20, 292, 218, "#8fc3e2", "#4a8fc0") + plate(56, 262, 29, "#3f86bd") + plate(116, 266, 25, "#69b3d6") + mug(152, 292, "#3f86bd") + mug(194, 292, "#fff") +
  // right: round window, net floats and hydrangeas
  dot(1052, 150, 60, "#d9b36a") + dot(1052, 150, 48, "url(#sky)") + path("M1006 164q46-12 92 0a48 48 0 0 1-92 0z", "#4fb0cf") + many(8, i => dot(1052 + Math.cos(i * 0.785) * 54, 150 + Math.sin(i * 0.785) * 54, 4, "#fff0c4")) +
  pot(1050, 340, 104, 56, "#5b9fd0", "#3f86bd") + rect(1006, 306, 88, 9, "#fff", `opacity=".85"`) + leaves(1050, 278, 66, 26, 40, 17, LEAF, 13) + many(5, i => blooms([1006, 1050, 1094, 1028, 1076][i], [258, 244, 260, 272, 274][i], 17, 13, 16, 9, ["#6d9be0", "#8fb6ee", "#b3cdf6"], 33 + i)) + bottle(1130, 340, 96, "#7cc4c0") + bottle(1164, 340, 74, "#e8b45c") +
  awning(300, 8, 600, 54, 12, ["#3f86bd", "#fff"]) + rect(296, 2, 608, 10, "#2f6ea6", `rx="3"`) +
  strung(-10, 30, 248, 44, 16, 7, "#c8b48c", (x, y, i) => path(`M${n(x - 14)} ${n(y)}h28l-14 30z`, ["#ea6550", "#fff", "#3f86bd", "#ffd166"][i % 4])) + strung(952, 44, 1210, 30, 16, 7, "#c8b48c", (x, y, i) => path(`M${n(x - 14)} ${n(y)}h28l-14 30z`, ["#3f86bd", "#ffd166", "#ea6550", "#fff"][i % 4])) +
  counter("#fdf8ea", "#1f4570"));

// -- evening: a pavement café in the city after dark --
const house = (x: number, w: number, top: number, wall: string, roof: string, seed: number) => {
  const d = dice(seed), cols = Math.floor(w / 44), gap = w / cols;
  return path(`M${x - 4} ${top}l14-22h${w - 20}l14 22z`, roof) + rect(x, top, w, 340 - top, wall) + rect(x - 4, top - 2, w + 8, 7, "#fff", `opacity=".14"`) +
    many(Math.floor((222 - top) / 46) * cols, i => { const wx = x + (i % cols) * gap + gap / 2 - 11, wy = top + 16 + Math.floor(i / cols) * 46, lit = d() > 0.42; return rect(wx, wy, 22, 28, lit ? "#ffd27a" : "#34457a", `rx="3"`) + rect(wx + 10, wy, 2.5, 28, wall); });
};
/** What stands in a lit shop window, in shadow. */
const goods = (x: number, w: number, kind: number) => {
  const c = "#c2703a", m = x + w / 2, more = `opacity=".6"`;
  return [
    path(`M${m - 9} 340v-24q0-6 6-8v-14h6v14q6 2 6 8v24zM${m + 13} 340v-18q0-5 5-6v-10h4v10q5 1 5 6v18zM${m - 25} 340v-20h11v20z`, c, more),
    path(`M${m - 22} 316h44v6h-44zM${m - 3} 322h6v18h-6zM${m - 15} 316v-10q15-14 30 0v10z`, c, more),
    path(`M${m - 14} 318h28l-4 22h-20zM${m} 318q-26-6-22-26 20 2 22 20 0-22 12-28 10 16-6 30 8-8 18-6-4 14-24 10z`, c, more),
  ][kind % 3];
};
const shopfront = (x: number, w: number, cloth: string, kind: number) =>
  rect(x, 236, w, 104, "#5a3040") + rect(x + 8, 246, w - 16, 94, "url(#lit)") + dot(x + w * 0.28, 282, 34, "url(#bulb)") + dot(x + w * 0.72, 282, 34, "url(#bulb)") + goods(x + 14, w / 2 - 22, kind) + goods(x + w / 2 + 8, w / 2 - 22, kind + 1) + rect(x + w / 2 - 3, 246, 6, 94, "#8a4a38") + awning(x - 4, 224, w + 8, 20, Math.round(w / 22), [cloth, "#ffe9c8"]);
const lantern = (x: number, y: number) =>
  dot(x, y + 20, 88, "url(#glow)") + rect(x - 4, y + 44, 8, 300, "#2a2440") + path(`M${x - 20} ${y}h40l-8 44h-24z`, "#ffe39a") + path(`M${x - 25} ${y}l25-22 25 22z`, "#2a2440") + line(`M${x} ${y}v44M${x - 20} ${y}l8 44h24l8-44`, "#2a2440", 4) + dot(x, y - 24, 5, "#2a2440");
const evening = page(
  fade("sky", "#16265c", "#2f4a97", "#7a6bb4", "#f0a27c") + fade("lit", "#ffe7a4", "#f9a94c") + fade("panel", "#7a4530", "#4a2620") + halo("glow", "#ffdc8a", 0.7) + halo("moon", "#dfe8ff", 0.55) + halo("bulb", "#fffbe0", 0.9),
  rect(-20, -20, 1240, 520, "url(#sky)") + many(34, i => dot((i * 197) % 1200, 12 + ((i * 71) % 130), 1.6 + (i % 3) * 0.8, "#fff", `opacity=".8"`)) + dot(520, 143, 96, "url(#moon)") + dot(520, 143, 25, "#fff6dc") + dot(512, 137, 6, "#eadfc0") + dot(529, 151, 4, "#eadfc0") +
  `<g filter="url(#far)">${many(16, i => rect(i * 80 - 20, 190 - ((i * 53) % 60), 74, 160, ["#5a5ea8", "#6d66b0", "#50569c"][i % 3]))}</g>` + many(10, i => rect(462 + (i % 5) * 24, 212 + Math.floor(i / 5) * 24, 8, 11, i % 3 ? "#f7c98a" : "#7d7cc0", `opacity=".8"`)) +
  house(-10, 170, 112, "#6b4a7c", "#3d3266", 3) + house(160, 140, 146, "#8a5676", "#4a3568", 5) + house(300, 150, 170, "#5d568f", "#383362", 8) + house(590, 140, 166, "#7d5480", "#443365", 12) + house(730, 150, 140, "#5a5a98", "#36346a", 14) + house(880, 150, 158, "#8c5a74", "#4a3568", 19) + house(1030, 180, 116, "#64508a", "#3a3266", 23) +
  oval(520, 330, 120, 90, "url(#glow)") + many(7, i => shopfront([-4, 168, 310, 598, 738, 890, 1040][i], [158, 126, 130, 124, 134, 132, 160][i], ["#c9584f", "#3f8f92", "#d98a3c", "#4f7fc0", "#c9584f", "#3f8f92", "#d98a3c"][i], i)) +
  leaves(520, 276, 48, 44, 70, 15, ["#2f5a56", "#417a62", "#5f9a68"], 9) + many(9, i => dot(520 + [-30, -6, 22, 36, -18, 8, 28, -38, 0][i], 276 + [-16, -32, -20, 6, 12, -4, 24, 14, 28][i], 4.5, "#ffe9a0")) + pot(520, 340, 60, 30, "#a35a48", "#c4705a") +
  lantern(262, 116) + lantern(938, 116) + lantern(1160, 134) + lantern(40, 134) +
  many(3, k => strung([-20, 380, 800][k], [50, 40, 40][k], [380, 800, 1220][k], [40, 40, 50][k], [36, 44, 36][k], 9, "#1c1c40", (x, y) => dot(x, y + 12, 30, "url(#glow)") + rect(x - 3, y, 6, 7, "#1c1c40") + dot(x, y + 13, 8, "#fff0b4"))) +
  counter("#e0a458", "#371a18"));

// -- winter: a log cabin with a fire lit --
const stone = (x: number, y: number, w: number, h: number, seed: number) => {
  const d = dice(seed);
  return rect(x, y, w, h, "#8f8078") + many(Math.floor(h / 26), r => { let out = "", at = x - d() * 20; while (at < x + w) { const s = 34 + d() * 26, a = Math.max(x + 1, at), b = Math.min(x + w - 1, at + s); if (b - a > 6) out += rect(a, y + r * 26 + 2, b - a - 3, 22, ["#b3a398", "#c4b5a8", "#a39288", "#bba99a"][Math.floor(d() * 4)], `rx="7"`); at += s; } return out; });
};
const fir = (x: number, y: number, w: number, h: number, colours: string[], snow = false) =>
  many(4, i => { const t = y - h + i * h * 0.21, s = (w / 2) * (0.46 + i * 0.18), b = t + h * 0.37; return path(`M${x} ${n(t)}Q${n(x + s * 0.4)} ${n(t + h * 0.22)} ${n(x + s)} ${n(b)}Q${x} ${n(b + h * 0.07)} ${n(x - s)} ${n(b)}Q${n(x - s * 0.4)} ${n(t + h * 0.22)} ${x} ${n(t)}z`, colours[i % colours.length]) + (snow ? path(`M${x} ${n(t)}Q${n(x + s * 0.3)} ${n(t + h * 0.18)} ${n(x + s * 0.62)} ${n(t + h * 0.24)}Q${x} ${n(t + h * 0.16)} ${n(x - s * 0.62)} ${n(t + h * 0.24)}Q${n(x - s * 0.3)} ${n(t + h * 0.18)} ${x} ${n(t)}z`, "#fff") : ""); });
const wreath = (x: number, y: number, r: number) =>
  many(40, i => { const a = i * 0.157, k = r + ((i * 7) % 5 - 2) * 3, wx = x + Math.cos(a) * k, wy = y + Math.sin(a) * k; return oval(wx, wy, 17, 7, ["#2f6b45", "#44875a", "#5fa46c"][i % 3], `transform="rotate(${Math.round(a * 57.3 + 60 + (i % 2) * 50)} ${n(wx)} ${n(wy)})"`); }) +
  many(9, i => dot(x + Math.cos(i * 0.7 + 0.3) * r, y + Math.sin(i * 0.7 + 0.3) * r, 5.5, "#dc3f3a")) + path(`M${x} ${y + r}l-30-13v28zM${x} ${y + r}l30-13v28z`, "#cf3b38") + path(`M${x - 4} ${y + r}l-12 34 12-6 4-26 4 26 12 6-12-34z`, "#b52f30") + dot(x, y + r, 7, "#ef6a5c");
const flame = (x: number, y: number, w: number, h: number, f: string) => path(`M${x} ${y}c${-w} 0 ${-w * 0.9} ${-h * 0.5} ${-w * 0.35} ${-h * 0.62}c0 ${h * 0.16} ${w * 0.2} ${h * 0.16} ${w * 0.2} 0c0 ${-h * 0.2} ${w * 0.1} ${-h * 0.3} ${w * 0.3} ${-h * 0.4}c0 ${h * 0.3} ${w * 0.75} ${h * 0.4} ${w * 0.7} ${h * 0.7}c0 ${h * 0.2} ${-w * 0.4} ${h * 0.32} ${-w * 0.85} ${h * 0.32}z`, f);
const snow = dice(4), flakes = many(54, i => dot(302 + snow() * 294, 84 + snow() * 200, 2 + (i % 3), "#fff", `opacity=".9"`));
const winter = page(
  fade("log", "#dfae76", "#cd9459", "#b0763f") + fade("sky", "#9cc0e4", "#dbe7f3", "#fbeef0") + fade("panel", "#b23d3a", "#7c2429") + halo("fire", "#ffb84a", 0.75) + halo("glow", "#ffe3a0", 0.6) + fade("shade", "#2f6b45", "#4f9a62"),
  many(10, i => rect(-20, i * 36 - 14, 1240, 36, "url(#log)") + rect(-20, i * 36 + 20, 1240, 3, "#7a4a24", `opacity=".5"`)) +
  // window
  rect(286, 68, 326, 252, "#7a4526", `rx="8"`) + `<svg x="300" y="82" width="298" height="224" viewBox="300 82 298 224">${rect(300, 82, 298, 224, "url(#sky)")}<g filter="url(#far)">${path("M270 250L372 128 452 226 530 118 650 250z", "#8fabd2")}${path("M342 164l30-36 30 37-14-5-14 10-16-9zM498 162l32-44 38 42-18-5-18 12-18-10z", "#fff")}</g>
  ${oval(380, 300, 190, 60, "#eef5fc")}${oval(560, 306, 150, 54, "#fff")}${fir(352, 282, 74, 118, ["#5f9086", "#4f8278"], true)}${fir(556, 288, 84, 136, ["#5f9086", "#4f8278"], true)}${fir(498, 268, 46, 72, ["#7ba59c", "#6b978f"], true)}${flakes}</svg>` +
  rect(443, 82, 12, 224, "#8a5028") + rect(300, 178, 298, 12, "#8a5028") + path("M300 306v-14q40-16 80-4t74-2 84 2 60-2v20z", "#fff") + rect(274, 314, 350, 16, "#a4683a", `rx="4"`) + path("M274 314q20-12 60-6t120-2 100 2 70 6v4H274z", "#fff", `opacity=".9"`) +
  path("M272 60h64q4 130-46 210l-22-6z", "#c8413d") + path("M626 60h-64q-4 130 46 210l22-6z", "#c8413d") + `<g stroke="#fff0d2" stroke-width="5" opacity=".5" fill="none"><path d="M290 60q4 120-10 200M314 60q4 110-20 190M608 60q-4 120 10 200M584 60q-4 110 20 190M272 110h64M270 160h56M270 210h40M626 110h-64M628 160h-56M628 210h-40"/></g>` + rect(262, 52, 374, 12, "#5e3417", `rx="6"`) +
  // fireplace
  stone(706, -10, 224, 350, 6) + dot(818, 290, 210, "url(#fire)") + path("M744 340v-74q0-44 74-44t74 44v74z", "#3a201c") + dot(818, 312, 74, "url(#fire)") + flame(790, 334, 34, 72, "#f47b2c") + flame(846, 334, 32, 64, "#f47b2c") + flame(818, 336, 40, 94, "#ff9d35") + flame(818, 336, 24, 58, "#ffdf75") + rect(768, 324, 100, 14, "#7a4526", `rx="7"`) +
  rect(686, 186, 264, 20, "#7a4526", `rx="4"`) + rect(686, 186, 264, 7, "#b87a48", `rx="3"`) + wreath(818, 112, 40) +
  many(4, i => { const x = [712, 742, 894, 924][i], h = [38, 26, 26, 38][i]; return dot(x, 178 - h, 34, "url(#glow)") + rect(x - 8, 186 - h, 16, h, "#fff3dc", `rx="3"`) + oval(x, 178 - h, 4, 8, "#ffc74f"); }) +
  // left: mugs and jars
  plank(24, 178, 206, "#d79a62", "#7a4526") + mug(44, 178, "#c8413d") + mug(92, 178, "#fff") + jar(146, 178, 40, 52, "#f3d9a8") + plank(24, 294, 206, "#d79a62", "#7a4526") + jar(42, 294, 42, 56, "#d9574a") + jar(98, 294, 38, 46, "#e9b54f") + mug(160, 294, "#5f9a7a") +
  strung(-10, 46, 214, 46, 20, 12, "#2f6b45", (x, y, i) => leaves(x, y + 4, 14, 10, 9, 12, ["#2f6b45", "#44875a", "#5fa46c"], 50 + i) + (i % 2 ? dot(x, y + 8, 5, "#dc3f3a") : "")) +
  // right: a small fir with lights
  dot(1070, 220, 170, "url(#glow)") + fir(1070, 316, 190, 244, ["#2f6b4a", "#3d7d57"]) + many(18, i => { const t = (i + 1) / 19, x = 1070 + Math.sin(i * 2.3) * 74 * t, y = 100 + t * 200; return dot(x, y, 13, "url(#glow)") + dot(x, y, 5, ["#ffe08a", "#ff8a70", "#fff3c8"][i % 3]); }) + path("M1070 58l6 12 13 2-10 9 3 13-12-7-12 7 3-13-10-9 13-2z", "#ffd558") + pot(1070, 344, 64, 30, "#b5794a", "#d39a68") +
  lamp(658, 20) + lamp(1160, 26) + lamp(246, 14) +
  counter("#f0dcb8", "#5c181e"));

export const LOOKS: Record<string, string> = { garden, seaside, evening, winter };
