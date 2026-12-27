// The pens and shared parts for every picture in the game, drawn as SVG on a 64 × 64 square.
// One look throughout: warm dark outline, flat colour, a soft highlight. No
// gradients, filters or ids, so pictures can repeat freely and Safari draws them all.

export const INK = "#4a2c22";
export type S = string;

// -- pen strokes -------------------------------------------------------------
export const w = 2.2;
/** Outlined path. */
export const p = (d: S, f: S, x = ""): S => `<path d="${d}" fill="${f}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${x}/>`;
/** Path without an outline. */
export const q = (d: S, f: S, o = 1): S => `<path d="${d}" fill="${f}" opacity="${o}"/>`;
/** Plain line. */
export const l = (d: S, c: S = INK, sw = w, o = 1): S => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
export const e = (x: number, y: number, rx: number, ry: number, f: S, t = ""): S => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" stroke="${INK}" stroke-width="${w}" ${t}/>`;
export const c = (x: number, y: number, r: number, f: S): S => e(x, y, r, r, f);
export const ne = (x: number, y: number, rx: number, ry: number, f: S, o = 1, t = ""): S => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" opacity="${o}" ${t}/>`;
export const r = (x: number, y: number, W: number, H: number, rx: number, f: S, t = ""): S => `<rect x="${x}" y="${y}" width="${W}" height="${H}" rx="${rx}" fill="${f}" stroke="${INK}" stroke-width="${w}" ${t}/>`;
export const nr = (x: number, y: number, W: number, H: number, rx: number, f: S, o = 1): S => `<rect x="${x}" y="${y}" width="${W}" height="${H}" rx="${rx}" fill="${f}" opacity="${o}"/>`;
/** Move, turn and size a drawing. */
export const at = (s: S, x: number, y: number, k = 1, a = 0): S => `<g transform="translate(${x} ${y}) rotate(${a} ${32 * k} ${32 * k}) scale(${k})">${s}</g>`;
export const dots = (pts: number[][], rr: number, f: S): S => pts.map(([x, y]) => ne(x, y, rr, rr, f)).join("");

// -- crockery ----------------------------------------------------------------
export const plate = (rim = "#dfe9ec"): S => e(32, 46, 28, 12, rim) + ne(32, 44.5, 20, 7.5, "#fff");
export const steam = (x = 32, y = 8): S => l(`M${x - 7} ${y + 8}q-3 -4 0 -7t0 -6M${x + 1} ${y + 7}q-3 -4 0 -7t0 -6M${x + 9} ${y + 8}q-3 -4 0 -7t0 -6`, "#b79f90", 2.2, 0.75);
/** A bowl with something in it; `top` is drawn over the filling. */
export const bowl = (fill: S, top = "", col = "#4f8f95"): S =>
  p("M6 32h52c0 15-9 24-18 24H24C15 56 6 47 6 32z", col) + q("M12 38c2 8 7 13 12 14-9-1-13-8-14-14z", "#fff", 0.35) + e(32, 32, 26, 9, "#f4ead9") + ne(32, 32.5, 21.5, 6.3, fill) + top;
/** Cup and saucer seen slightly from above. */
export const cup = (liquid: S, top = "", col = "#fff"): S =>
  e(31, 53, 24, 6, "#dfe9ec") + p("M48 29c12-3 13 14-2 14", "none") + p("M11 25h40c0 17-6 27-14 27H25c-8 0-14-10-14-27z", col) + q("M15 32c1 9 5 15 9 17-7-2-11-9-12-17z", "#9fb9bf", 0.5) + e(31, 25, 20, 6.5, "#fff") + ne(31, 25.6, 16.5, 4.4, liquid) + top;
/** Tall glass, 0 = empty. */
export const glass = (liquid: S, top = "", straw = ""): S =>
  (straw ? l("M38 30L45 4", "#8a4a44", 4.4) + l("M38 30L45 4", straw, 2.6) : "") + p("M16 14h32l-4 44H20z", "#eaf5f6") + q("M18.4 22h27.2l-3.2 34H21.6z", liquid) + q("M21 24h4l2 29h-3.5z", "#fff", 0.45) + l("M16 14h32l-4 44H20z", "#8fb3bd", 1.7) + top;
export const ice = (x: number, y: number, a = 0): S => `<rect x="${x}" y="${y}" width="9" height="9" rx="2" fill="#fff" opacity=".75" transform="rotate(${a} ${x + 4} ${y + 4})"/>`;

// -- parts used by several dishes ----------------------------------------------
export const bean = p("M14 38C10 22 28 8 42 14s12 26-4 34S18 52 14 38z", "#8a5233") + l("M20 44c6-10 8-6 14-14s4-10 9-13", "#5b321e", 3) + q("M19 32c1-7 7-13 14-14-6 4-10 8-11 14z", "#fff", 0.28);
export const cocoaTop = "#7b4427";
export const leaf = (x: number, y: number, k = 1, a = 0, f = "#6fae4b"): S => at(p("M32 8c14 10 16 30 0 48C16 38 18 18 32 8z", f) + l("M32 18v34", "#3f7a33", 2), x, y, k, a);
export const mint = (x: number, y: number): S => q(`M${x} ${y}c-7-1-9-6-8-9 6-1 9 3 8 9zM${x} ${y}c1-7 6-9 10-8 0 6-4 9-10 8z`, "#57a04a");
export const tomatoSlice = (x: number, y: number, rr: number): S => c(x, y, rr, "#e4553d") + ne(x, y, rr * 0.7, rr * 0.7, "#f38a6b") + dots([[x - rr * 0.3, y - rr * 0.2], [x + rr * 0.3, y - rr * 0.2], [x, y + rr * 0.35]], rr * 0.16, "#ffe2a8");
export const strawberry = p("M32 56C18 48 10 34 14 24c4-8 32-8 36 0 4 10-4 24-18 32z", "#e2413f") + dots([[22, 30], [32, 32], [42, 30], [27, 40], [37, 40], [32, 48]], 1.6, "#ffd98a") + p("M32 24c-6 4-12 2-15-2 5-1 8-3 9-6 3 0 5 1 6 3 1-2 3-3 6-3 1 3 4 5 9 6-3 4-9 6-15 2z", "#5ea145") + l("M32 18V9", "#3f7a33", 3);
export const cherries = l("M22 42C22 26 30 16 42 10M44 44C46 30 44 18 42 10", "#4d7a35", 3) + p("M42 10c8-5 15-2 17 3-6 4-13 3-17-3z", "#6fae4b") + c(20, 45, 11, "#c9283b") + c(44, 47, 11, "#d93648") + ne(16, 41, 3, 4, "#fff", 0.5) + ne(40, 43, 3, 4, "#fff", 0.5);
export const banana = p("M12 14c4-3 7-2 8 1 3 16 14 26 32 27 4 1 4 6 1 8C32 58 10 42 12 14z", "#f8cf45") + l("M19 26c5 14 16 22 32 22", "#cf9a27", 2) + q("M12 14c4-3 7-2 8 1l-1 5-7-1zM52 42c4 1 4 6 1 8l-5 1 0-9z", "#7c5a2c");
export const bananaSlice = (x: number, y: number): S => c(x, y, 5.5, "#fbe9a6") + dots([[x - 1.6, y], [x + 1.6, y], [x, y - 1.8]], 0.9, "#a67c38");
export const egg1 = p("M32 8c11 0 19 16 19 28S43 56 32 56 13 48 13 36 21 8 32 8z", "#f5d9b8") + q("M22 22c3-7 7-10 11-10-6 4-9 9-10 16-1 3-3-1-1-6z", "#fff", 0.7);
export const friedEgg = p("M8 40c-2-9 6-12 12-13 4-8 18-9 22-2 9-1 17 6 14 14-2 8-12 6-17 9-6 5-14 4-17 0-6 1-12-1-14-8z", "#fff") + e(31, 35, 9.5, 8, "#f9b233") + ne(28, 32, 3, 2.2, "#fff", 0.7);
export const bacon = p("M6 26c8-8 14 6 22-1s14 5 30-5v18c-14 9-20-3-29 4S14 34 6 45z", "#cf4c42") + l("M7 32c8-7 13 6 22-1s14 5 28-5", "#fbd3bd", 4) + l("M8 41c6-6 12 4 20-2s16 4 29-5", "#fbd3bd", 2.4);
export const crispBacon = p("M6 26c8-8 14 6 22-1s14 5 30-5v18c-14 9-20-3-29 4S14 34 6 45z", "#a3382a") + l("M7 32c8-7 13 6 22-1s14 5 28-5", "#eaa877", 4) + l("M8 41c6-6 12 4 20-2s16 4 29-5", "#d98d5f", 2.4);
export const sausage = (f: S, marks = ""): S => p("M8 30c-2-9 8-14 14-8 8 8 14 9 24 6 10-2 14 10 6 15C36 52 14 48 8 30z", f) + l("M14 27c6 11 18 15 32 11", "#fff", 2.6, 0.35) + marks;
export const cookedSausage = sausage("#9a4a2a", l("M20 30l-3 7M30 36l-2 8M41 36l0 8", "#5d2817", 2.6));
export const patty = (f: S, y = 32): S => p(`M8 ${y}c0-9 48-9 48 0v5c0 10-48 10-48 0z`, f);
export const loaf = p("M8 38c-4-10 4-20 14-20h20c10 0 18 10 14 20-1 10-4 12-10 12H18c-6 0-9-2-10-12z", "#d68f45") + l("M20 22c5 3 6 8 5 13M31 20c5 4 6 9 5 15M42 21c5 4 6 9 5 14", "#fae0ac", 4) + q("M10 40c1 6 4 8 8 8h28c4 0 7-2 8-8-6 4-38 4-44 0z", "#9a5a26", 0.5);
/** A slice of sandwich bread seen from the side. */
export const slice = (y: number): S => p(`M8 ${y}c0-5 48-5 48 0v3c0 4-48 4-48 0z`, "#e0a45c") + l(`M12 ${y}h40`, "#f8dfb0", 2.4);
export const cheeseLayer = (y: number): S => p(`M7 ${y}h50l-8 7-6-5-9 8-9-7-6 4z`, "#fbc63f");
export const lettuceLayer = (y: number): S => p(`M5 ${y}q4-4 8 0t8 0 8 0 8 0 8 0 8 0 6 0q0 5-5 5t-7 0-8 1-8-1-8 1-8-1-9 0-3-5z`, "#83bf55");
export const tomatoLayer = (y: number): S => p(`M10 ${y}h44v4H10z`, "#e4553d");
export const bunTop = (y: number): S => p(`M7 ${y}c0-26 50-26 50 0 0 3-50 3-50 0z`, "#d98f42") + q(`M13 ${y - 6}c3-8 11-12 18-12-7 3-11 6-13 12z`, "#fff", 0.35) + dots([[26, y - 13], [36, y - 14], [44, y - 8], [32, y - 7], [21, y - 6]], 1.5, "#fdf0cf");
export const bunBase = (y: number): S => p(`M8 ${y}h48v4c0 6-48 6-48 0z`, "#d98f42");
export const fry = (x: number, y: number, h: number, a: number): S => `<rect x="${x}" y="${y}" width="6" height="${h}" rx="1.5" fill="#f9cd55" stroke="${INK}" stroke-width="1.8" transform="rotate(${a} ${x + 3} ${y + h})"/>`;
export const friesPile = (x: number, y: number): S => fry(x, y, 20, -24) + fry(x + 5, y - 3, 22, -9) + fry(x + 11, y - 2, 22, 6) + fry(x + 16, y, 20, 22) + fry(x + 8, y + 3, 18, -2);
export const pancakeStack = (top = ""): S => plate() + [44, 37, 30].map(y => p(`M12 ${y - 3}c0-8 40-8 40 0v4c0 8-40 8-40 0z`, "#d9914a") + ne(32, y - 3.6, 18.4, 4.6, "#f3c67d")).join("") + top;
export const cakeBody = (sponge: S, icing: S, top = "", drip = true): S =>
  plate() + p("M12 24v20c0 9 40 9 40 0V24z", sponge) + l("M12.6 35c4 7 34 7 38.8 0", icing, 4) + e(32, 24, 20, 8, icing) + (drip ? p("M12 24c0 8 3 9 5 9s2-3 4-3 2 7 5 7 2-6 5-6 3 8 6 8 2-9 5-9 2 4 4 4 6-3 6-10c-2 9-38 9-40 0z", icing) : "") + ne(32, 23, 14, 4, "#fff", 0.25) + top;
export const fishShape = (body: S, belly: S): S => p("M4 34c8-16 28-18 42-6l12-9c1 9 1 19 0 27l-12-8C32 50 12 48 4 34z", body) + q("M7 36c10 9 24 9 36 2-10 13-28 11-36-2z", belly) + c(15, 31, 2.6, "#fff") + ne(15, 31, 1.3, 1.3, INK) + l("M23 26c3 5 3 10 0 15", INK, 1.8);
export const salmonSlice = (f: S, line: S): S => p("M9 30C12 16 30 12 44 18c12 5 15 16 10 24-4 6-12 6-18 5-5 0-8 3-14 4C12 52 7 42 9 30z", f) + l("M17 40c1-9 9-15 17-15M25 43c1-6 6-10 13-10M36 42c2-4 6-6 11-5", line, 2.4);
export const grillMarks = l("M20 24l22 18M30 20l20 16M14 32l18 14", "#5d2817", 3, 0.75);
export const lobster = (f: S, d: S): S =>
  l("M25 18C22 10 16 6 10 5M39 18c3-8 9-12 15-13", d, 2.4) + p("M20 26C10 26 4 20 6 10c5 0 7 2 8 6 2-3 5-4 8-2 1 6 0 9-2 12zM44 26c10 0 16-6 14-16-5 0-7 2-8 6-2-3-5-4-8-2-1 6 0 9 2 12z", f) + l("M22 34l-10 2M22 40l-9 5M42 34l10 2M42 40l9 5", d, 3) + p("M32 14c8 0 11 8 11 16 0 10-4 20-5 24h-12c-1-4-5-14-5-24 0-8 3-16 11-16z", f) + l("M23 34h18M24 41h16M26 48h12", d, 2.4) + p("M26 54l-6 7h24l-6-7z", f) + ne(28, 21, 1.6, 1.6, INK) + ne(36, 21, 1.6, 1.6, INK);
export const dough = (f: S): S => p("M8 42C6 26 22 18 34 20s24 8 22 22c-1 10-46 10-48 0z", f) + q("M16 34c3-7 9-10 16-10-6 3-10 6-12 11z", "#fff", 0.6);
export const croissantBody = p("M6 46C4 26 18 12 32 12s28 14 26 34c-1 5-6 5-9 1-3-8-8-12-17-12s-14 4-17 12c-3 4-8 4-9-1z", "#dd9440") + l("M14 44L9 30M20 37L17 18M32 35V12M44 37l3-19M50 44l5-14", "#8f5120", 2.4) + q("M22 20c5-4 12-5 18-3-6 0-12 1-16 5z", "#fff", 0.4);
export const chocBar = (x = 0, y = 0): S => `<g transform="translate(${x} ${y}) rotate(-12 32 32)">` + r(17, 6, 30, 50, 3, "#74402a") + l("M27 8v22M37 8v22M18 18h28M18 29h28", "#4f2819", 2) + p("M15 30l5-3 5 3 4-3 5 3 5-3 5 3 5-3v29H15z", "#d2504a") + nr(15.500, 40, 33, 8, 0, "#f7d9a0") + "</g>";
export const cheeseWedge = p("M6 36L40 14c10 2 17 9 18 20L6 38z", "#fddb74") + p("M6 37h52v15H6z", "#fbc63f") + ne(18, 45, 4, 3.4, "#dd9b25") + ne(35, 43, 3, 2.6, "#dd9b25") + ne(47, 47, 4, 3, "#dd9b25") + ne(38, 27, 4, 2.4, "#eab13a");
export const butter = p("M12 32l10-10h34l-8 10z", "#fff0a8") + p("M12 32h36v14H12z", "#fbdd62") + p("M48 32l8-10v14l-8 10z", "#e8bf42") + e(32, 50, 27, 5, "#dfe9ec") + p("M12 32h36v15H12z", "#fbdd62") + p("M48 32l8-10v14l-8 11z", "#e8bf42") + l("M24 32v15", "#e0b23a", 1.8);
export const tomato = p("M32 56C16 56 8 47 8 35s10-19 24-19 24 7 24 19-8 21-24 21z", "#e4553d") + q("M14 34c1-6 5-10 11-12-4 4-6 8-7 13z", "#fff", 0.5) + p("M32 19c-6 6-12 5-16 2 5-1 9-3 11-6 2-2 8-2 10 0 2 3 6 5 11 6-4 3-10 4-16-2z", "#5ea145") + l("M32 17l2-9", "#3f7a33", 3.4);
export const onion = p("M32 8c1 9 24 14 24 30 0 12-11 18-24 18S8 50 8 38C8 22 31 17 32 8z", "#c98a52") + l("M32 14c-10 10-14 24-6 41M32 14c10 10 14 24 6 41", "#8f5a30", 2) + q("M15 34c2-6 6-9 11-12-4 6-6 10-7 16z", "#fff", 0.4) + l("M28 57l-3 4M32 57v4M36 57l3 4", "#8f5a30", 1.8);
export const ringPath = (x: number, y: number, rx: number, ry: number, ix: number, iy: number, dy = 0): S =>
  `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0zM${x - ix} ${y + dy}a${ix} ${iy} 0 1 1 ${ix * 2} 0a${ix} ${iy} 0 1 1 ${-ix * 2} 0z`;
export const onionRing = (x: number, y: number, rr: number, f: S, k = 5): S => p(ringPath(x, y, rr + k / 2, rr + k / 2, rr - k / 2, rr - k / 2), f, 'fill-rule="evenodd"');
export const cornCob = (char = ""): S => at(p("M32 4c9 6 13 18 12 32-1 8-5 14-12 14s-11-6-12-14C19 22 23 10 32 4z", "#fbcf3e") + [14, 21, 28, 35, 42].map((y, i) => dots([[26 - (i % 2), y], [32, y + 1], [38 + (i % 2), y]], 2.2, "#e5a31e")).join("") + char + p("M32 60C18 56 12 42 14 26c8 6 13 14 18 26 5-12 10-20 18-26 2 16-4 30-18 34z", "#79b04e") + l("M20 38c3 7 7 12 12 16M44 38c-3 7-7 12-12 16", "#4b7d35", 2), 0, 0, 1, 28);
export const kernel = (x: number, y: number, a: number): S => `<path d="M${x} ${y - 7}c6 0 8 5 7 9-1 5-13 5-14 0-1-4 1-9 7-9z" fill="#fbcf3e" stroke="${INK}" stroke-width="2" transform="rotate(${a} ${x} ${y})"/>` + ne(x - 1.500, y - 3, 1.6, 1.2, "#fff", 0.8);
export const puff = (x: number, y: number, k = 1, f = "#fff6dc"): S => `<path transform="translate(${x} ${y}) scale(${k})" d="M-7 1c-3-4 0-8 4-7 1-4 8-4 9 0 4 0 6 5 3 7 1 5-5 7-8 5-4 3-9 0-8-5z" fill="${f}" stroke="${INK}" stroke-width="${1.7 / k}"/><circle cx="${x}" cy="${y + 1}" r="${2 * k}" fill="#efb84a" opacity=".8"/>`;
export const popTub = (f = "#fff6dc", top = ""): S => [[18, 22], [28, 17], [39, 18], [48, 23], [23, 12], [34, 9], [43, 12]].map(([x, y]) => puff(x, y, 1.05, f)).join("") + p("M11 26h42l-5 32H16z", "#fff8ee") + q("M12.200 27h6.500l3 30h-5zM26 27h5.500v30h-4zM38.500 27H45l-3.500 30h-4.500z", "#d2504a") + l("M11 26h42l-5 32H16z", "#9c2f2b", 1.6) + top;
export const scoop = (x: number, y: number, rr: number, f: S): S => p(`M${x - rr} ${y}c0-${rr * 1.35} ${rr * 2}-${rr * 1.35} ${rr * 2} 0 1 4-3 5-5 3-2 3-6 3-8 0-2 3-6 2-7 0-3 2-7 1-6-3z`, f) + ne(x - rr * 0.35, y - rr * 0.5, rr * 0.25, rr * 0.18, "#fff", 0.7);
/** Footed ice cream dish. */
export const coupe = (inside: S, over = ""): S => inside + p("M10 32h44c-1 10-9 17-18 17v5h7v4H21v-4h7v-5c-9 0-17-7-18-17z", "#cfe7ea") + q("M15 36c2 5 6 9 11 10-6 0-10-4-13-10z", "#fff", 0.8) + over;
export const swirl = (x: number, y: number, k = 1): S => `<g transform="translate(${x} ${y}) scale(${k})">` + p("M-14 10c-3-5 1-9 5-9-3-6 4-9 8-8-1-4 2-7 4-9 1 4 5 6 3 10 6 1 7 6 4 8 5 1 6 6 3 8-6 4-22 4-27 0z", "#fffaf0") + l("M-8 2c5 3 12 2 17-1M-2-7c3 2 5 1 7 0", "#d9c7ac", 1.8) + "</g>";
export const potatoShape = p("M10 40C4 26 18 12 34 13s26 14 21 28-38 18-45-1z", "#c9965a") + dots([[22, 30], [36, 24], [44, 36], [28, 42]], 1.8, "#8a5f33") + q("M16 30c2-6 8-11 15-12-6 4-9 8-10 13z", "#fff", 0.3);
export const pepperShape = p("M20 17c5-3 9 0 12 2 3-2 7-5 12-2 9 4 10 15 7 25-2 9-6 16-11 16-3 0-5-2-8-2s-5 2-8 2c-5 0-9-7-11-16-3-10-2-21 7-25z", "#f6c62e") + l("M25 24c-3 9-3 19 0 27M39 24c3 9 3 19 0 27", "#c48d12", 2.2) + q("M16 34c-1-6 1-11 5-13-2 4-3 8-2 13z", "#fff", 0.6) + p("M22 20c3-4 7-4 8-6 0-4-1-6-4-8l5-3c4 4 4 7 4 11 2 2 5 2 7 6-4 3-7 0-10 3-3-3-6 0-10-3z", "#5ea145");
export const lemonShape = p("M6 34c4-3 6-18 24-19 16 0 20 8 22 13 4 1 7 4 5 8-3 3-5 4-8 5-5 9-14 12-23 11C12 51 9 40 6 34z", "#f9d93e") + q("M17 30c2-5 7-9 13-10-5 4-8 7-9 12z", "#fff", 0.6) + dots([[34, 40], [42, 34], [28, 44]], 1.2, "#d9ab22");
export const lemonSlice = (x: number, y: number, k = 1): S => c(x, y, 9 * k, "#f9d93e") + ne(x, y, 6.6 * k, 6.6 * k, "#fff6c2") + l(`M${x} ${y - 6 * k}v${12 * k}M${x - 5.2 * k} ${y - 3 * k}l${10.4 * k} ${6 * k}M${x - 5.2 * k} ${y + 3 * k}l${10.4 * k} ${-6 * k}`, "#f0c62f", 1.6);
export const pie = (fill: S, crust: S): S => p("M7 34h50l-7 18H14z", "#b9c6ca") + e(32, 33, 27, 10, crust) + ne(32, 32.500, 21, 6.8, fill) + l("M14 31l22 8M22 27l24 9M50 31l-22 8M42 27l-24 9", INK, 5.600) + l("M14 31l22 8M22 27l24 9M50 31l-22 8M42 27l-24 9", crust, 3);
export const basket = (col = "#c98d4e"): S => p("M8 34h48l-6 22H14z", col) + l("M10 42h44M12 49h40M20 34l3 22M32 34v22M44 34l-3 22", "#8a5a2b", 1.8);
export const pastaTop = l("M16 30c6-5 12 6 18 0s10 4 14-1M18 34c6-5 10 5 16 0s8 3 12 0M22 27c4-3 8 4 13 0s6 1 8 1", "#f7d982", 3.6) + l("M16 30c6-5 12 6 18 0s10 4 14-1", "#dcae4a", 1.2);
export const tin = (body: S, band: S): S => p("M13 16h38v36c0 6-38 6-38 0z", body) + nr(14, 26, 36, 18, 0, band) + e(32, 16, 19, 6, "#dfe9ec") + l("M13 16v36c0 6 38 6 38 0V16");

// -- the regulars' secret dishes -------------------------------------------------
export const casserole = (fill: S, top = "", col = "#4f8f95"): S => p("M3 32c0-10 58-10 58 0l-4 17c-3 6-47 6-50 0z", col) + q("M9 40c1 5 3 8 6 10-1-3-2-7-2-9z", "#fff", 0.35) + e(32, 31, 28, 9.5, "#f4ead9") + ne(32, 31.4, 24.5, 7.2, fill) + top;
export const strands = (f: S, d: S, dy = 0): S => ["M17 31c5-8 13-6 15 0s9 4 14-3", "M18 35c6 3 9-5 15-4s7 5 13 1", "M22 27c5-4 10-2 13 1s6 0 9-2"].map(path => `<g transform="translate(0 ${dy})">` + l(path, d, 4.6) + l(path, f, 3) + "</g>").join("");
export const shrimp = (x: number, y: number, k = 1, a = 0): S => at(p("M46 18C30 8 10 18 12 36c1 10 10 16 20 14l-1-9c-5 1-9-2-9-7 0-9 12-12 20-7z", "#f58a66") + l("M36 15l-3 9M24 18l3 8M15 27l8 4M15 40l8-3", "#fbd0ba", 2.6) + p("M30 50l10-4 1 6 5 4-12 2z", "#e2613f") + ne(42, 19, 1.6, 1.6, INK), x, y, k, a);
export const slicedLoaf = (f: S, inside: S, top = ""): S => plate() + p("M6 40c-3-12 4-20 14-20h22c10 0 16 8 14 20 0 6-3 8-8 8H14c-5 0-8-2-8-8z", f) + p("M36 48V31c-4-7 3-12 10-12s14 5 10 12v17z", inside) + top;
export const muffin2 = (x: number, y: number, f: S): S => p(`M${x - 10} ${y}h20l-3 14h-14z`, "#d2504a") + l(`M${x - 5} ${y + 2}l1 11M${x} ${y + 2}v11M${x + 5} ${y + 2}l-1 11`, "#a53a34", 1.6) + p(`M${x - 13} ${y}c-3-7 3-10 6-11 2-6 13-6 15 0 4 1 8 5 5 11-4 3-22 3-26 0z`, f);
export const stuffed = (x: number, f: S): S => p(`M${x - 12} 30c-3 8 1 22 7 22 2 0 3-1 5-1s3 1 5 1c6 0 10-14 7-22z`, f) + p(`M${x - 13} 30c0-9 5-12 13-12s13 3 13 12c-4 3-7-1-10 2s-6 3-8 0-5 1-8-2z`, "#fbc63f") + dots([[x - 5, 24], [x + 4, 22], [x + 6, 27], [x - 1, 28]], 1.7, "#b5552e");
export const tortilla = (y: number): S => e(32, y, 24, 8, "#f2cf7c") + dots([[22, y - 2], [36, y + 2], [42, y - 2], [28, y + 3]], 1.6, "#c98d3e");
export const taco = (x: number, y: number): S => `<g transform="translate(${x} ${y})">` + p("M4 26C5 4 35 0 40 22c-4 5-32 8-36 4z", "#e8ae45") + p("M5 22q3-6 6-3t5-5 6-1 5-4 6 2 5 1 3 8L6 26z", "#7fbd4f") + dots([[13, 17], [22, 12], [31, 13]], 2.800, "#e4553d") + p("M2 32C3 10 34 6 40 28c-3 6-36 9-38 4z", "#f4c55c") + dots([[12, 26], [20, 20], [28, 25], [33, 19]], 1.3, "#c98d3e") + "</g>";
export const roll = (x: number, y: number, f: S, m: S, glaze: S): S => `<g transform="translate(${x} ${y})">` + p("M6 4h26c6 0 6 15 0 15H6z", f) + e(6, 11.5, 5, 7.6, f) + e(6, 11.5, 2.900, 4.8, m) + l("M15 6l4 10M22 6l4 10", glaze, 2) + "</g>";
export const breadTri = (x: number, y: number, a: number): S => `<g transform="translate(${x} ${y}) rotate(${a})">` + p("M-11 9L0-10l11 19z", "#dc9c4c") + p("M-7 6.500L0-6l7 12.500z", "#fbe3a6") + "</g>";
export const foldedCrepe = (x: number, y: number, a: number): S => at(p("M8 44C10 22 28 8 56 10c2 16-10 36-30 42-8 1-17-2-18-8z", "#f0c26c") + l("M14 44c4-14 18-26 40-30M22 48c8-8 20-18 32-32", "#c98d3e", 2) + dots([[24, 34], [36, 26], [34, 38], [46, 22]], 1.8, "#cf943f"), x, y, 0.62, a);

/** A finished picture from its parts. */
export const frame = (parts: S): S => `<svg viewBox="-1 -3 66 68" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" overflow="visible">${parts}</svg>`;

/** Glass cake stand: a foot under a plate whose top is at height y. */
export const stand = (y = 50): S =>
  p(`M27 ${y}h10c0 5 1 7 6 9 0 3.500-22 3.500-22 0 5-2 6-4 6-9z`, "#8fcccc") + e(32, y, 30, 7.500, "#9fd8d6") + ne(32, y - 0.8, 25.500, 5, "#d5f1ee")
  + l(`M5 ${y + 1.5}c4 3.500 12 5 19 5.300`, "#fff", 1.600, 0.9);
