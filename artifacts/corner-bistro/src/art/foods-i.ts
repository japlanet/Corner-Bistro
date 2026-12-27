import { crispBacon, dots, e, fishShape, friedEgg, l, ne, p, plate, q, r, ringPath, shrimp, type S } from "./kit.ts";

// Sandwiches, burgers, rolls and pizzas.

// -- colours -------------------------------------------------------------------
const BUN = "#d98f42", CRUST = "#cb7f34", CRUMB = "#fbe3b0", PATTY = "#74391f", CHEDDAR = "#fcc537", GREEN = "#83bf55";
const TOMATO = "#e4452f", MAYO = "#fff9ea", GRILLED = "#f2bd6c", CHAR = "#74371a", CRISPY = "#eba236", BBQ = "#6e1f12", HAM = "#f59a97";

// -- tools -----------------------------------------------------------------------
/** Place a drawing made around 0,0: turned by a, sized by k (and ky upright). The points themselves are moved,
 *  because the painter fits each picture by its outline and measures turned groups far too large. */
const put = (s: S, x: number, y: number, a = 0, k = 1, ky = k): S => {
  const C = Math.cos(a * Math.PI / 180), N = Math.sin(a * Math.PI / 180);
  const pt = (u: number, v: number, rel: boolean): S => `${(u * k * C - v * ky * N + (rel ? 0 : x)).toFixed(2)} ${(u * k * N + v * ky * C + (rel ? 0 : y)).toFixed(2)}`;
  const move = (d: S): S => (d.match(/[a-z][^a-z]*/gi) ?? []).map(part => {
    const cmd = part[0], low = cmd.toLowerCase(), rel = cmd === low, n = (part.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    if (low === "z") return "z";
    if (cmd === "H" || cmd === "V") throw new Error("put cannot move an absolute H or V: " + d);
    if (low === "h" || low === "v") return "l" + pt(low === "h" ? n[0] : 0, low === "v" ? n[0] : 0, true);
    if (low === "a") return "a" + [n[0] * k, n[1] * ky, n[2] + a, n[3], n[4]].join(" ") + " " + pt(n[5], n[6], true)
      + (n.length > 7 ? move("a" + n.slice(7).join(" ")) : "");
    return cmd + n.flatMap((v, i) => (i % 2 ? [] : [pt(v, n[i + 1], rel)])).join(" ");
  }).join("");
  const place = `translate(${x} ${y}) rotate(${a}) scale(${k} ${ky})`;
  let depth = 0;
  return s.replace(/<(\/?)(\w+)([^>]*)>/g, (tag, close, name, rest) => {
    if (name === "g" && close) { depth--; return tag; }
    const inside = depth > 0;
    if (name === "g") depth++;
    if (inside || close) return tag;
    if (name === "path" && !/ transform=/.test(rest)) return tag.replace(/ d="([^"]*)"/, (_, d) => ` d="${move(d)}"`);
    return / transform="/.test(rest) ? tag.replace(' transform="', ` transform="${place} `) : `<${name} transform="${place}"${rest}>`;
  });
};
/** A layer that hangs down in round lobes, one depth each, left to right. */
const drape = (x0: number, x1: number, y: number, depths: number[], f: S, up = 3): S => {
  const dx = (x1 - x0) / depths.length;
  return p(`M${x0} ${y}Q${(x0 + x1) / 2} ${y - up * 2} ${x1} ${y}` + [...depths].reverse().map(d => `c0 ${d * 1.33}-${dx} ${d * 1.33}-${dx} 0`).join("") + "z", f);
};
/** A wavy rasher seen from the side, n waves long. */
const rasher = (x0: number, x1: number, y: number, amp: number, n: number, th: number, f = "#b23a2b"): S => {
  const dx = (x1 - x0) / n, waves = [...Array(n).keys()].map(i => (i % 2 ? amp : -amp));
  const wave = (dy: number): S => `M${x0} ${y + dy}` + waves.map(a => `q${dx / 2} ${a} ${dx} 0`).join("");
  return p(wave(0) + `v${th}` + [...waves].reverse().map(a => `q-${dx / 2} ${a}-${dx} 0`).join("") + "z", f) + l(wave(th * 0.45), "#f6c39c", th * 0.28);
};
/** Top half of a round bun, flat side at y. */
const dome = (x: number, y: number, W: number, H: number, f = BUN, seeds = true): S =>
  p(`M${x - W / 2} ${y}c0-${H * 1.36} ${W}-${H * 1.36} ${W} 0 0 3.500-${W} 3.500-${W} 0z`, f)
  + q(`M${x - W * 0.39} ${y - H * 0.3}c${W * 0.06}-${H * 0.32} ${W * 0.2}-${H * 0.5} ${W * 0.34}-${H * 0.54}-${W * 0.13} ${H * 0.16}-${W * 0.2} ${H * 0.3}-${W * 0.24} ${H * 0.54}z`, "#fff", 0.35)
  + (seeds ? dots([[-0.15, 0.6], [0.06, 0.8], [0.24, 0.6], [0.06, 0.45], [-0.27, 0.27], [0.36, 0.28]].map(([a, b]) => [x + a * W, y - b * H]), 1.5, "#fff3d2") : "");
/** Bottom half of a round bun, flat side at y. */
const heel = (x: number, y: number, W: number, h: number, f = BUN): S =>
  p(`M${x - W / 2} ${y}h${W}c1 ${h * 0.7}-3 ${h}-9 ${h}h-${W - 18}c-6 0-10-${h * 0.3}-9-${h}z`, f) + l(`M${x - W / 2 + 3} ${y + 1.800}h${W - 6}`, CRUMB, 2);
const pattyAt = (x: number, y: number, W: number, h: number): S =>
  p(`M${x - W / 2} ${y + h / 2}c-1-${h * 0.7} 5-${h / 2} 9-${h / 2}h${W - 18}c5 0 10 0 9 ${h / 2}s-5 ${h / 2}-9 ${h / 2}h-${W - 18}c-5 0-10 0-9-${h / 2}z`, PATTY)
  + dots([[-0.36, 0.55], [-0.2, 0.7], [0, 0.55], [0.18, 0.72], [0.35, 0.5]].map(([a, b]) => [x + a * W, y + b * h]), 1.1, "#4a2010");
/** A tomato slice lying down. */
const tom = (x: number, y: number, rx: number, ry: number): S => e(x, y, rx, ry, TOMATO) + ne(x, y - 0.4, rx * 0.72, ry * 0.6, "#f78d6c") + dots([[x - rx * 0.35, y], [x + rx * 0.35, y], [x, y - ry * 0.2]], 0.9, "#ffe6a6");
/** An onion ring lying down. */
const oring = (x: number, y: number, k = 1, f = "#e8a53c"): S =>
  put(ne(0, -1, 9, 4, "#8a4a1c") + p(ringPath(0, 0, 15, 8.500, 7.500, 3.300, -1.500), f, 'fill-rule="evenodd"') + l("M-11.500 1.500l2 2M-4 5l2 1M5 5.500l2-1M11 1l1.500-1.500M-7-5l2-1M4-6l2 .5", "#a9661c", 1.500), x, y, 0, k);
/** Fried chicken in craggy crumbs, 60 wide and 22 high. */
const crispy = p("M-29 1c-2-4 0-7 3-7 0-5 5-6 8-4 2-4 8-4 11-1 3-3 9-3 12 0 3-3 9-2 11 1 4-2 9 0 9 4 4 1 5 5 2 8 1 4-3 6-7 5-2 4-8 4-11 1-3 4-9 3-11 1-3 3-9 3-11-1-4 3-9 1-9-3-4 1-7-1-7-4z", CRISPY)
  + l("M-20-3q3-3 5 0M-8-6q3-3 5 1M5-4q3-4 6 0M17-2q3-3 5 1M-14 3q3 3 6 0M0 3q3 3 6 0M12 4q3 2 5-1", "#a9611a", 1.900) + l("M-23-3l1-2M-1-7l2 0M12-6l2 .5", "#ffe2a0", 1.800);
/** A sliced mushroom. */
const mush = p("M-9 0C-10-11 10-11 9 0 8 3 5 3 3.500 2 3.500 5 4.500 7 3.500 9h-7C-4.500 7-3.500 5-3.500 2-5 3-8 3-9 0z", "#f4dfba") + l("M-7-1.500C-6-8.500 6-8.500 7-1.500", "#a8713f", 2) + l("M-3.500 0q3.500-2.500 7 0", "#8a5630", 1.700);
/** A thin slice of black truffle. */
const truffle = p("M-8.500 1c-1-5 3-8.500 8.500-8.500S9.500-5 9 0 5 8 0 8-8 6-8.500 1z", "#33231e") + ne(0, 0.200, 6.200, 5.200, "#8d6b53") + l("M-4.500-1.500c2 1 3-1 3-3M1.500-4c-1 2 1 3 0 4.500 1.500.500 2.500-1 4-.500M-4 2.500c2-1 2.500 0 4-1.500M1 4.500c0-1.500 1.500-1.500 2-2.500", "#fff0d8", 1.300);
/** Sesame, herbs and other small bits: [x, y, angle]. */
const bits = (pts: number[][], rx: number, ry: number, f: S): S => pts.map(([x, y, a]) => ne(x, y, rx, ry, f, 1, `transform="rotate(${a} ${x} ${y})"`)).join("");
/** Tangled shreds: a dark cord under each bright one. */
const shreds = (paths: S[], f: S, d: S, sw = 3): S => paths.map(s => l(s, d, sw + 1.800) + l(s, f, sw)).join("");
const leafy = (x: number, y: number, k: number, a: number): S => put(p("M0-11C8-6 9 5 0 12-9 5-8-6 0-11z", "#55a83f") + l("M0-7L0 8", "#2f7030", 1.700), x, y, a, k);

// -- baguettes, drawn level around 0,0 and 62 long ----------------------------------
const subBack = p("M-30 2C-32-10-22-14-12-14L12-14C22-14 32-10 30 2z", CRUST) + q("M-27 2C-27-7-19-10-11-10L11-10C19-10 27-7 27 2z", CRUMB);
const subFront = (f = BUN): S => p("M-31 1C-22 5 22 5 31 1 32 11 23 15 12 15L-12 15C-23 15-32 11-31 1z", f) + l("M-24 7l6 4M-10 8.500l6 4M4 8.500l6 4M18 7.500l5 3", "#fae0ac", 2.400) + l("M-27 4.200C-18 6.500 18 6.500 27 4.200", CRUMB, 1.500);

// -- pizza ----------------------------------------------------------------------
const salami = (x: number, y: number, rr: number): S => e(x, y, rr, rr * 0.94, "#c5342c") + ne(x, y, rr * 0.76, rr * 0.7, "#dd5145") + dots([[-0.4, -0.2], [0.1, -0.45], [0.4, 0.05], [-0.1, 0.1], [0.15, 0.48], [-0.38, 0.35]].map(([a, b]) => [x + a * rr, y + b * rr]), rr * 0.11, "#ffd0b4");
/** A quarter of a pizza with its point at 0,0, opening down and to the right. */
const quarterPizza = (top: S, f: S): S => p("M0 0L26 0C27 15 15 27 0 26z", f) + p("M26-1c4 0 5 2 5 4C29 19 18 29 4 31c-3 0-5-1-5-5C13 26 25 15 26-1z", "#cf8538") + l("M27.500 5C25 17 17 25 5 28", "#f3c885", 1.700) + top;

// -- eggs Benedict and royale --------------------------------------------------------
const poached = (x: number, y: number, k: number): S => put(p("M-17 4C-19-6-9-14 0-14S19-6 17 4C15 9-15 9-17 4z", "#fff9e8"), x, y, 0, k);

/** Hollandaise poured over a poached egg W wide and H high, its lobes reaching down by each depth. */
const sauced = (x: number, y: number, W: number, H: number, depths: number[]): S => {
  const dx = W / depths.length;
  return p(`M${x - W / 2} ${y}c0-${H * 1.34} ${W}-${H * 1.34} ${W} 0` + [...depths].reverse().map(d => `c0 ${d * 1.33}-${dx} ${d * 1.33}-${dx} 0`).join("") + "z", "#ffd02e");
};

export default {
  // Fried egg draped over the front, bacon out of both sides, lid tipped back.
  breakfastroll:
    heel(32, 49, 50, 12) + rasher(1, 63, 43, 7, 6, 7)
    + put(dome(0, 0, 50, 21), 33, 27, 5)
    + p("M5 34c-1-6 6-8 12-7 9-3 22-3 30 0 7-1 13 2 12 8-1 5-6 5-8 8-2 5-8 5-11 3-3 4-10 5-13 1-5 2-11 1-12-4-4-1-9-4-10-9z", "#fffdf6")
    + e(32, 35, 11, 7.500, "#fba51f") + ne(28, 32, 4, 2, "#fff", 0.750),

  // The one she asked for: thick grilled chicken, cheese running over it, wavy bacon, tomato.
  chickenbacon:
    heel(32, 54, 54, 8) + tom(13, 51.500, 11.500, 4.600) + tom(51, 51.500, 11.500, 4.600) + tom(32, 52.500, 12.500, 5)
    + p("M1 39C0 28 14 25 30 26c20 0 33 1 33.500 11C63 48 51 50 34 50S2 50 1 39z", "#fbdcab")
    + l("M7 45.500l5-8M20 48.500l7-12M35 49l7-12M50 47l6-9", CHAR, 3.800)
    + p("M3 26h58c0 4-3 5-6 6-4 1-4 5-7 5s-4-3-8-4-6 0-8 4-2 9-6 9-3-7-6-10-8-2-12-4-5-3-5-6z", "#ffc90f") + l("M24.500 37l1 5", "#fff3b0", 2.200)
    + rasher(1, 63, 21.500, 8, 6, 8.500, "#b02f22") + dome(32, 20.500, 54, 18.500),

  // Toast cut corner to corner, the long cut side towards us.
  blt:
    p("M3 50h58l-2 7c-1 2-2 2-4 2H9c-2 0-3 0-4-2z", CRUST) + l("M7 52.500h50", CRUMB, 2.600)
    + drape(2, 62, 45, [6, 8, 6, 8, 6, 8, 6], GREEN) + tom(16, 43, 13, 4.500) + tom(48, 43, 13, 4.500) + tom(32, 44, 13, 4.500)
    + rasher(1, 63, 33, 8, 6, 8)
    + p("M3 28h58v4c0 2-1 3-3 3H6c-2 0-3-1-3-3z", CRUST) + l("M6 31.500h52", CRUMB, 2.800)
    + p("M3 28L28 5c3-2 5-2 8 0l25 23z", "#e5a552") + q("M11 26L30 9c1-1 3-1 4 0l19 17z", "#f9d793") + bits([[26, 19, 30], [35, 15, -20], [40, 22, 10], [31, 23, 0], [20, 23, -30]], 2.200, 1.300, "#d99a4c"),

  // Craggy fried chicken far bigger than its bun.
  chickenburger:
    heel(32, 52, 44, 10) + drape(4, 60, 47, [5, 8, 6, 8, 6, 8, 5], GREEN) + dome(32, 25, 42, 20) + put(crispy, 32, 36, 0, 1.040),

  // Two onion rings and dark sauce running down.
  bbqburger:
    heel(29, 52, 48, 9) + pattyAt(29, 41, 54, 12) + dome(29, 24, 46, 20)
    + [34, 28].map((y, i) => r(3 + i * 3, y - 3.500, 52 - i * 6, 8, 4, "#eeb04a") + l(`M${10 + i * 4} ${y}l3 1.500M${22 + i} ${y + 1}l3-1M${43 - i * 3} ${y - 1}l3 1.500`, "#a9661c", 1.700)).join("")
    + drape(2, 56, 37, [8, 18, 6, 12, 19, 8], BBQ, 1) + l("M15.500 42v7M42 42v5", "#e88a62", 2.400)
    + put(ne(0, 0, 6, 8, "#7a3b18") + p(ringPath(0, 0, 12, 14, 5.500, 7), "#f3b74e", 'fill-rule="evenodd"') + l("M-9-4l2-2M-2-11.500l3 1M7-7l2 2M9 4l-1 3M2 11l-3 .5M-8 6l2 2", "#a9661c", 1.900), 50, 46, 14),

  // Split along the top like a pocket, packed with prawns.
  prawnroll:
    p("M4 38C2 18 16 9 32 9s30 9 28 29z", CRUST) + q("M8 38C7 22 18 13 32 13s25 9 24 25z", CRUMB)
    + p("M3 37c-2-5 3-8 6-6 1-6 7-7 10-3 3-5 9-5 12 0 3-5 9-5 12 0 4-4 9-2 10 3 5-1 8 2 7 6v8H4z", GREEN)
    + shrimp(-1, 8, 0.560, -16) + shrimp(29, 8, 0.560, 16) + shrimp(13, 1, 0.620, 4)
    + l("M8 37C12 30 16 31 18 36S25 42 28 35 35 30 38 36 46 41 49 34 54 33 56 36", "#c9a878", 5.600) + l("M8 37C12 30 16 31 18 36S25 42 28 35 35 30 38 36 46 41 49 34 54 33 56 36", MAYO, 3.800)
    + p("M3 40c8 5 50 5 58 0 1 13-10 21-29 21S2 53 3 40z", BUN) + q("M8 48c2 6 7 8 13 9-9 0-15-4-13-9z", "#fff", 0.350),

  // A whole battered fish, tail and all, longer than the bun.
  fishburger:
    heel(29, 51, 46, 10) + drape(6, 52, 47, [2, 3.500, 9, 3, 2, 6, 2], MAYO) + dome(28, 27, 44, 21)
    + p("M2 37C3 26 18 23 33 26c6 1 10 3 14 5l12-8c3 0 4 2 3 5l-4 9 4 10c1 3-1 4-3 4l-12-8c-5 3-9 5-15 6C16 51 1 48 2 37z", CRISPY)
    + l("M11 33q3-3 6 0M23 31q3-3 6 0M35 34q3-3 5 0M15 42q3 3 6 0M28 43q3 3 6 0M41 40q2 2 4 0", "#a9611a", 2) + l("M52 34l5-4M52 41l5 4", "#a9611a", 2) + l("M8 33q3-4 8-4", "#ffe2a0", 2.200),

  // One long stick, with two slices cut from it.
  baguette:
    put(p("M-35 1C-34-8-22-11-10-11L10-11C22-11 34-8 35 0 34 9 22 12 10 12L-10 12C-22 12-34 9-35 1z", "#d4883a")
      + [-20, -7, 6, 19].map(x => p(`M${x - 6} 6C${x - 4} 0 ${x} -7 ${x + 7} -8 ${x + 7} -2 ${x + 1} 5 ${x - 6} 6z`, "#fbe0a6")).join(""), 30, 27, -38, 0.940)
    + [[37, 50, -12], [51, 44, 10]].map(([x, y, a]) => put(e(1.500, 1.500, 9, 10.500, "#b96f2b") + e(0, 0, 9, 10.500, "#d4883a") + ne(0, 0, 6.800, 8.300, CRUMB) + dots([[-2, -3], [2.500, 0], [-1, 4]], 1.200, "#e3b978"), x, y, a)).join(""),

  // Four big meatballs under tomato sauce and cheese.
  meatballsub:
    put(subBack + drape(-29, 29, -1, [5, 6, 5, 6], "#d93a22")
      + [-19, 0, 19].map(x => e(x, -6, 10.500, 10, "#8a4526") + dots([[x - 7, -4], [x + 6, -8], [x + 7, -3]], 1.100, "#5a2812")).join("")
      + drape(-28, 28, 0, [6, 10, 4, 7, 11, 4, 8], "#e03c22", 5)
      + p("M-25-9c4-8 10-6 13-1 3 4 5 2 7-2 3-5 9-4 11 1 2 4 4 3 7-1 4-5 10-3 12 3 1 4-4 4-5 8s-4 4-5 0-6-4-8-1-2 7-5 7-3-5-5-7-5 0-7 1-4 1-5-2-7-1-10-6z", "#fff3c4")
      + p("M-31 3C-22 7 22 7 31 3 32 12 23 16 12 16L-12 16C-23 16-32 12-31 3z", BUN) + l("M-22 9l6 4M-4 10l6 4M14 9l6 4", "#fae0ac", 2.600), 32, 33, -10, 0.960, 1.220),

  // Soft white bun folded round glazed chicken.
  bao:
    e(32, 52, 31, 10, "#3f7f86") + ne(32, 50.500, 25, 6.800, "#5fa3a8")
    + put(p("M-28 8C-34-14-16-29 4-28S34-12 27 8z", "#fff3dc")
      + [[-14, -13, -24], [2, -17, 0], [17, -12, 24]].map(([x, y, a]) => put(e(0, 0, 7.500, 8.500, "#6fb23f") + ne(0, 0, 5.500, 6.400, "#e6f5bd") + dots([[-1.500, -3], [1.800, -1]], 0.900, "#a6cf6a"), x, y, a)).join("")
      + [[-15, -1], [15, -1], [0, -4]].map(([x, y]) => put(p("M-10 2C-12-6-5-10 1-9c7-1 11 4 10 10-2 6-19 7-21 1z", "#c04c18") + q("M-6-3c2-3 5-4 8-3-3 1-5 2-6 5z", "#ffd9a0", 0.900), x, y)).join("")
      + bits([[-18, 0, 20], [-11, -3, 60], [-2, -8, 0], [5, -5, 40], [12, -3, -30], [19, 0, 10]], 1.700, 1, "#fff6d8")
      + p("M-29 4C-22 11 16 11 28 4 33 18 19 24 0 24S-33 18-29 4z", "#fffaf0") + l("M-20 13c10 4 28 4 38-1", "#e6cfac", 1.900), 31, 32, -15),

  // One tall stack: bacon, poached egg, sauce, running yolk.
  benedict:
    plate("#e2a94a") + heel(32, 42, 42, 10, "#e0a050") + rasher(3, 61, 36, 7, 6, 8) + poached(32, 30, 1.300)
    + sauced(32, 25, 42, 15, [8, 14, 5, 10, 18, 7]) + p("M34 13c5-2 11 2 12 7 1 4-3 5-3 9s1 11-3 12-4-6-4-11-7-4-8-9 2-7 6-8z", "#fb8410")
    + ne(20, 19, 4, 2.200, "#fff", 0.700) + bits([[16, 26, 30], [28, 16, -40], [27, 27, 20], [22, 23, -10]], 2.200, 1, "#4f9a3c"),

  // Split on the slant: grilled chicken strips, green pesto, tomato.
  pestochicken:
    put(subBack + [-20, -2, 16].map(x => put(e(0, 0, 9, 9, TOMATO) + ne(0, 0, 6.300, 6.300, "#f78d6c") + dots([[-2.500, -2], [2.500, -2], [0, 2.500]], 1, "#ffe6a6"), x, -9)).join("")
      + [-19, -4, 11, 23].map((x, i) => put(p("M-9 2C-10-6-3-9 2-8c7 0 9 5 8 10-1 6-18 6-19 0z", GRILLED) + l("M-5 4l4-9M1 5l4-9", CHAR, 2.500), x, -1 + (i % 2), 8)).join("")
      + subFront() + drape(-28, 28, 1, [7, 12, 6, 9, 13, 6, 9], "#5fae1f", -0.500) + l("M-15 5v4M5 5v5", "#c6ea7a", 1.900) + bits([[-18, 6, 20], [-2, 4, 60], [10, 7, 0], [22, 4, 30]], 1.500, 0.900, "#3b7a1c"), 34.500, 33.500, -34, 0.900, 1.200),

  // Cut end up, foil round the bottom.
  burrito:
    put(e(0, -13, 18.500, 9, "#e2b26a")
      + p("M-16-12c-3-6 1-10 5-10 1-5 8-7 12-4 5-3 11 0 11 5 5 2 6 7 3 11-6 6-25 6-31-2z", "#fff8e4") + bits([[-2, -24, 20], [-12, -15, -50], [3, -20, 70], [13, -20, 40]], 2.300, 1, "#e3cfa4")
      + p("M-15-12c-2-7 4-11 9-9 5 1 6 7 3 11-3 4-11 3-12-2z", "#eda953") + l("M-11-11l3-7M-6-10l3-6", CHAR, 2.400)
      + p("M1-11c-2-6 2-10 7-9 6-1 9 4 7 9-2 5-12 6-14 0z", "#7fc02f") + q("M4-14c1-3 3-4 6-4-2 1-3 3-4 5z", "#e4f3a8")
      + p("M-6-7c-1-5 4-7 7-6 4 0 6 4 4 7-3 3-10 3-11-1z", TOMATO)
      + p("M-18.500-13C-14-3 14-3 18.500-13 19 4 18 16 16 27c-1 6-31 6-32 0C-18 16-19 4-18.500-13z", "#f6dba2") + bits([[-12, 1, 70], [12, 0, 60], [1, 3, 20], [-4, -2, 0]], 2.900, 1.700, "#c98d3e")
      + p("M-19 9l6-3 6 4 7-4 7 4 6-4 6 3c0 8-1 13-2 19-1 7-33 7-34 0-1-6-2-11-2-19z", "#c3d0da") + l("M-12 15l3 12M-2 14l-2 15M8 15l-3 8M13 14l-2 14", "#8797a6", 1.900) + l("M-15 13l2 8", "#fff", 2.400), 32, 30, 22, 0.960),

  // Three toasted wedges, cheese and chicken at the cut edges.
  quesadilla:
    [[24, 28, -30], [41.500, 32, 14]].map(([x, y, a]) => put(
      p("M-20-10C-10-19 10-19 20-10L3 27c-2 4-4 4-6 0z", "#c98232")
      + p("M-21-14L-3 23c1 3 5 3 6 0L21-14l1 7-6 9c1 5-3 7-4 3L4 21c1 6-2 11-4 11s-4-5-3-10l-6-10c0 6-5 5-5-1l-7-12c-3-2-3-6-1-8z", "#ffc414")
      + [[-13, 2, 62], [12, 5, -62], [-6, 16, 62]].map(([u, v, b]) => put(p("M-4.500 1c0-5 8-5 9 0 0 4-9 4-9 0z", "#f7d096"), u, v, b)).join("")
      + p("M-21-15C-11-25 11-25 21-15L3 21c-2 4-4 4-6 0z", "#f3c878") + l("M-12-13L-3 5M0-17v26M12-13L3 5", "#8a4a1c", 3), x, y, a, 0.930)).join(""),

  // Lid leaning back, mushrooms tumbling over the cheese.
  mushcheeseburger:
    heel(32, 53, 52, 9) + pattyAt(32, 41, 58, 13) + drape(3, 61, 40, [6, 3, 11, 4, 12, 3, 7], CHEDDAR, 2)
    + put(dome(0, 0, 48, 20), 36, 24, 14)
    + put(mush, 13, 32, -24, 1.050) + put(mush, 51, 34, 22, 1.050) + put(mush, 32, 33, 4, 1.250),

  // A cone of naan with red chicken heaped out of the top.
  tandooriwrap:
    p("M8 22C10 8 20 5 32 5s23 4 25 17L40 40H22z", "#e2b26a")
    + [[14, 21, -20], [51, 20, 20], [32, 11, 0]].map(([x, y, a]) => put(e(0, 0, 8, 9, "#5faa3a") + ne(0, 0, 6, 7, "#e6f5bd") + dots([[-2, -2], [2, 0], [-1, 3]], 1, "#a6cf6a"), x, y, a)).join("")
    + [[22, 20, -20], [42, 19, 25], [32, 25, 0]].map(([x, y, a]) => put(p("M-10 2c-2-7 4-11 10-10 7-1 12 4 10 10-2 7-18 8-20 0z", "#e2431c") + l("M-5 2l3-6M1 3l3-6", "#6d1a0c", 2.500), x, y, a)).join("")
    + p("M6 25c6 6 14 8 24 7 10 1 20-2 28-8 1 5-1 9-3 13L39 59c-3 4-9 4-12 0L9 38c-3-4-4-8-3-13z", "#f3cd88")
    + p("M58 24c1 5-1 9-3 13L39 59c-3 4-9 4-12 0 14-6 22-18 26-32z", "#ecbd70") + bits([[18, 38, 40], [28, 44, 30], [30, 36, 0], [47, 40, -50], [40, 51, -50]], 3.600, 2.200, "#b87431"),

  // Glossy dark bun under melted cheese and slices of black truffle.
  truffleburger:
    heel(32, 53, 50, 9, "#b9692a") + pattyAt(32, 42, 56, 12) + drape(4, 60, 41, [5, 9, 4, 11, 5, 8], "#ffe08a", 1) + dome(32, 38, 54, 29, "#b9692a", false)
    + p("M8 27C12 12 24 9 32 9s20 3 24 18c0 6-6 6-7 1-1 8-7 9-8 2-2 6-8 6-9 1-1 9-8 9-9 1-2 5-8 5-9-2-1 5-7 4-6-3z", "#ffe9a8") + put(truffle, 20, 20, -14) + put(truffle, 44, 20, 20) + put(truffle, 32, 12, 0, 1.050),

  // Thick slices with a dark edge and pink ring, hanging out of the front.
  brisketroll:
    heel(32, 53, 52, 9) + drape(2, 62, 47, [6, 9, 6, 9, 6, 9, 6], GREEN) + dome(32, 24, 50, 20)
    + [[54, 36, -8], [40, 37, -3], [25, 37, 3], [10, 36, 8]].map(([x, y, a]) => put(p("M-9-11L8-11c2 7 2 14 0 20-2 4-14 4-16 0-2-7-3-14-1-20z", "#4a1e12") + q("M-7-11L6.500-11c1 7 1 13-.5 18.500-2 2.500-10 2.500-12 0-1.500-6-2-12-1-18.500z", "#e08078") + q("M-5.500-11L5.200-11c.8 7 .8 12-.5 17-1 1.700-8.200 1.700-9.200 0-1.200-5-1.500-11-1-17z", "#c98a5a") + l("M-3-4q3 1.500 6 0M-3 1q3 1.500 6 0", "#8f4f2c", 1.600), x, y, a)).join("")
    + drape(4, 60, 26, [6, 3, 10, 4, 8, 3], BBQ, 2) + l("M31 28v4M50 27v2", "#e88a62", 1.900),

  // Two muffin halves in pink salmon, with sauce and dill.
  eggsroyale:
    e(32, 47, 31, 13, "#4f86a8") + ne(32, 45.500, 25, 9, "#eef6fa")
    + [[17, 34], [47, 34]].map(([x, y]) => heel(x, y + 8, 27, 9, "#e0a050") + drape(x - 15, x + 15, y + 2, [8, 12, 8, 11], "#ff8f6e", 2) + l(`M${x - 12} ${y + 5}q3 3 5 0M${x - 3} ${y + 8}q3 3 5 0M${x + 7} ${y + 5}q2 3 4 0`, "#ffd9c8", 1.700)
      + poached(x, y - 6, 0.840) + sauced(x, y - 9, 26, 10, [5, 11, 4, 8]) + ne(x - 7, y - 14, 3, 1.700, "#fff", 0.700)
      + l(`M${x - 4} ${y - 9}l10-5M${x - 1} ${y - 10.500}l0-4M${x + 2} ${y - 12}l0-4M${x} ${y - 11}l4 2M${x + 3} ${y - 12.500}l4 2`, "#3f8a35", 1.700)).join(""),

  // Dark bun, amber smoked cheese, an onion ring as a hat, curls of smoke.
  smokeburger:
    heel(32, 53, 50, 9, "#b5652a") + pattyAt(32, 42, 57, 12) + drape(3, 61, 41, [5, 11, 4, 13, 5, 10, 4], "#ff8a12", 2) + l("M16 45v4M44 45v4", "#ffd08a", 2)
    + dome(32, 36, 52, 20, "#b5652a", false) + oring(32, 19, 1.350, "#f0b045") + l("M32 17V5", "#8a5a2b", 2.400) + e(32, 5, 3.500, 3.500, TOMATO)
    + l("M7 24q-4-5 0-9t0-9M57 24q4-5 0-9t0-9", "#a99a95", 3, 0.850),

  // Split croissant with folds of ham.
  hamcroissant:
    p("M4 56C2 34 18 22 32 22s30 12 28 34c-1 4-6 4-9 0-3-7-8-9-19-9s-16 2-19 9c-3 4-8 4-9 0z", "#c27a30")
    + [[12, 44, -58], [19, 38, -34], [45, 38, 34], [52, 44, 58], [32, 37, 0]].map(([x, y, a]) => put(p("M-9-6L9-6C11 2 10 9 5 9 2 9 2 5 0 5s-2 4-5 4c-5 0-6-7-4-15z", HAM) + l("M-5-1v6M5-1v6", "#ffd6d2", 1.900), x, y, a, 1.050)).join("")
    + p("M4 42C1 18 16 5 32 5s31 13 28 37c-1 5-6 5-9 1-3-8-8-12-19-12s-16 4-19 12c-3 4-8 4-9-1z", "#e39a42")
    + l("M13 40L6 27M20 33L14 13M32 31V6M44 33l6-20M51 40l7-13", "#8f5120", 2.400) + q("M20 13c5-4 11-5 17-4-6 1-11 2-15 6z", "#fff", 0.450),

  // Pressed flat with a waffle grid, ham and cheese along the cut side.
  cuban:
    p("M3 36L24 48 61 26v10c0 2-1 3-3 4L28 58c-2 1-4 1-6 0L5 48c-2-1-2-2-2-4z", CRUST) + l("M5 45l19 11 35-20", CRUMB, 2.400)
    + p("M2 34L24 46 62 23c1 4 1 7-3 8-1 5-6 3-8 5-1 5-6 3-8 5-2 5-6 3-8 5-2 5-7 4-9 5-4 2-6-3-10-4-5 0-4-5-8-6-4 0-4-4-3-7z", HAM)
    + p("M2 31L24 43 62 20c1 4 0 6-4 7l-8 4c0 5-4 6-5 3l-9 5c-1 6-5 7-6 3l-5 3c-3 2-5 0-7-1-1 4-5 3-5-2l-8-5c-3-1-4-4-3-6z", CHEDDAR)
    + p("M4 32c-3-2-3-6 0-8L36 6c3-2 6-2 9 0l15 9c3 2 3 6 0 8L29 41c-3 2-6 2-9 0z", "#e6a04a")
    + l("M12 20l24 16M22 14l24 16M32 8.500l23 14M12 35L49 9M21 40L58 16M5 28L40 6", "#8f4d1d", 2.300),

  // Open half, thick white brie, honey running off, dipper above.
  briebaguette:
    put(p("M-31 5C-22 8 22 8 31 5 32 14 22 19 12 19L-12 19C-22 19-32 14-31 5z", BUN)
      + drape(-30, 30, -4, [11, 14, 18, 12, 17, 12], "#fff0b8", 3) + p("M-31-8L31-8v5c0 3-2 4-5 4L-26 1c-3 0-5-1-5-4z", "#fff9e6") + l("M-25 3v4M5 3v8", "#fffdf0", 2.400)
      + p("M-31-8C-32-18-22-22-12-22L12-22C22-22 32-18 31-8 20-5-20-5-31-8z", "#d4883a") + [-17, 17].map(x => p(`M${x - 7}-10C${x - 5}-14 ${x}-18 ${x + 6}-19 ${x + 6}-14 ${x}-10 ${x - 7}-10z`, "#fbe0a6")).join("")
      + p("M-10-17c4-5 9-4 14-4 6 0 8 3 7 7-1 3-3 4-3 8s1 15-3 15-3-9-4-14-5-3-6 1 0 8-3 8-3-5-3-9-2-7 1-12z", "#f79c0a") + l("M-5-17q4-1.500 8-1", "#ffe79a", 2.400), 32, 42.500, -8, 0.960)
    + put(l("M0-4L0-22", "#8a5a2b", 5) + l("M0-4L0-22", "#d9a25e", 3) + e(0, 0, 6.500, 8, "#f0ad3c") + l("M-5.500-3h11M-6.300 0h12.600M-5.500 3h11", "#8a5a2b", 1.700), 38, 15, 52, 0.850),

  // Shredded chicken in a heap over pink and green slaw.
  pulledroll:
    heel(32, 53, 52, 9)
    + p("M2 47c0-5 6-7 12-6h36c7-1 12 1 12 6 1 6-4 8-8 6-3 4-8 4-10 1-3 4-9 4-12 0-3 4-9 3-11-1-3 3-8 3-10-1-5 2-9 0-9-5z", "#f3f0cf")
    + l("M7 46c3 5 7-1 10 5M24 47c4 5 7-1 11 5M42 47c3 5 8-1 11 4", "#b0579c", 2.400) + l("M13 45c4 4 7 0 9 6M34 46c4 4 6 1 9 6M52 45q4 1 5 5", "#f08a2c", 2.400) + l("M4 48q4 0 5 4M29 47q1 4 4 7M20 46q3 1 4 5", "#7fb93f", 2.200)
    + dome(32, 23, 48, 19)
    + p("M3 37c-2-9 6-14 14-13 9-3 22-3 30 0 9-1 16 4 14 13-3 8-55 8-58 0z", "#a8541f")
    + shreds(["M6 37c4-9 12-6 17-10", "M12 41c3-8 10-4 14-12", "M22 42c2-7 10-6 12-15", "M34 42c0-7 9-6 9-14", "M44 41c0-6 8-5 7-12", "M54 39c1-4 4-5 2-10", "M8 31c4 5 9 2 14 7", "M28 33c5 4 9 1 13 6", "M43 32c4 4 8 1 12 5"], "#eda557", "#a8541f", 2.600),

  // Heaped slices of beef under a flood of cheese sauce, wrapped in paper.
  philly:
    put(subBack
      + p("M-28 0c-3-8 2-14 9-13 3-6 11-6 14-2 4-5 12-4 14 0 5-3 11 0 12 5 6 0 9 5 7 10z", "#6d3319")
      + shreds(["M-24-1c2-9 9-3 11-11", "M-14 0c1-8 9-5 9-14", "M-3 0c1-8 9-4 10-13", "M9 0c0-7 8-4 8-11", "M19 0c1-5 6-3 5-8"], "#a35a32", "#5a2812", 3.600)
      + subFront() + p("M-23-7c5-5 9 1 14-4s10-5 14-1 9-1 13 2 6 0 7 4-4 4-4 8 0 8-3 8-3-5-4-8-5-2-5 3 1 13-3 13-3-7-4-12-6-3-6 1-1 8-4 8-3-5-4-8-5-1-6 1-4 3-5-2-3-8 0-13z", "#ffcb2e") + l("M-18-6q4-3 7 0M1-8q5-2 8 1", "#fff3b4", 2.200)
      + p("M-32 12c10 3 54 3 64 0l-5 10c-12 4-42 4-54 0z", "#fffaf0") + l("M-20 16l2 6M-6 17v6M8 17v6M21 16l-2 6", "#d2504a", 2.400), 34, 31, 12, 0.940, 1.200),

  // Half a round loaf, cut face towards us, in broad coloured bands.
  muffuletta:
    p("M3 41C1 16 14 5 32 5s31 11 29 36v10c0 6-3 9-9 9H12c-6 0-9-3-9-9z", "#b8692c") + q("M7 40C6 20 17 10 32 10s26 10 25 30v11c0 3-2 5-5 5H12c-3 0-5-2-5-5z", CRUMB)
    + dots([[24, 17], [34, 14], [41, 19], [30, 21], [18, 22]], 1.300, "#e3b978") + bits([[14, 13, -40], [22, 7, -20], [33, 5.500, 0], [44, 8, 25], [53, 17, 55]], 1.800, 1, "#fff3d2")
    + drape(4, 60, 45, [6, 8, 6, 8, 6], "#f9c21f", 0) + r(4, 38, 56, 8.500, 3.500, "#fff8e2")
    + [11, 25, 39, 53].map(x => e(x, 36, 8.500, 4, "#c5342c") + dots([[x - 3, 36], [x + 1, 35], [x + 4, 37]], 0.900, "#ffd0b4")).join("")
    + drape(3, 61, 27, [6, 8, 6, 8, 6, 8], HAM, 1) + l("M9 27q3 3 5 1M28 28q3 3 5 1M47 28q3 3 5 1", "#ffd6d2", 1.800),

  // Everything at once, tall and narrow, held with a stick.
  towerburger:
    heel(32, 57, 38, 6) + pattyAt(32, 50, 44, 7.500) + drape(11, 53, 49, [3, 7, 3, 6], CHEDDAR, 0) + put(crispy, 32, 42, 0, 0.800)
    + pattyAt(32, 28.500, 44, 7.500) + rasher(7, 57, 27, 5, 6, 5) + drape(10, 54, 35, [3, 6, 3, 7, 3], CHEDDAR, -1) + dome(32, 25, 40, 16) + l("M32 13V4", "#8a5a2b", 2.400) + p("M32 1l13 4-13 4z", TOMATO),

  // Seen from above, slices of salami edge to edge.
  salamipizza:
    e(32, 32, 30, 29, "#cf8538") + ne(32, 32, 26.500, 25.500, "#f3c885") + ne(32, 32, 25, 24, "#d63f26") + ne(32, 32, 23.200, 22.200, "#fccb4c")
    + salami(32, 32, 8.500) + [0, 60, 120, 180, 240, 300].map(a => salami(32 + 16.500 * Math.cos((a + 15) * Math.PI / 180), 32 + 15.800 * Math.sin((a + 15) * Math.PI / 180), 7.600)).join("")
    + bits([[24, 24, 20], [41, 24, -40], [22, 38, 60], [42, 39, 10], [32, 43, 80]], 1.900, 1, "#4f9440"),

  // Red, white and green on a wooden paddle, crust blistered by the clay oven.
  margherita:
    put(p("M-5 0h10v16c0 6-10 6-10 0z", "#a8683a"), 47.500, 45.500, -45) + e(29, 30, 29, 28.500, "#c98d4e")
    + e(29, 29, 26, 25.500, "#e2a552") + bits([[7, 22, 70], [17, 7, -30], [40, 6, 25], [53, 24, 80], [49, 44, -50], [28, 53, 0], [9, 41, 60]], 3.800, 2, "#7a4320") + ne(29, 29, 20.500, 20, "#de3a22")
    + [[19, 20, 0], [38, 18, 40], [42, 35, 80], [27, 42, 10], [14, 34, 60]].map(([x, y, a]) => put(p("M-6 1C-8-4-2-7 2-6 7-6 8 0 6 3 3 7-5 6-6 1z", "#fff8e6"), x, y, a)).join("")
    + leafy(29, 23, 0.850, -8) + leafy(22, 32, 0.850, -110) + leafy(36, 32, 0.850, 115),

  // Four quarters pulled apart, one for each cheese.
  fourcheese:
    put(quarterPizza(dots([[9, 9], [18, 7], [8, 18]], 2, "#f9b52a") + l("M6 5l3 1M14 13l3-1", "#d98a16", 1.900), "#fccb4c"), 33.500, 33.500, 0, 0.950)
    + put(quarterPizza(p("M4 5c4-3 9 0 8 4s-8 3-8-4zM15 4c4-2 8 1 7 5s-8 2-7-5zM5 15c4-2 8 1 7 5s-8 2-7-5z", "#fff"), "#e8502f"), 30.500, 33.500, 90, 0.950)
    + put(quarterPizza(dots([[6, 6], [13, 4], [19, 8], [11, 12], [5, 14], [9, 20], [16, 15]], 2, "#5a7fb8") + l("M7 10q3-2 4-6M14 9q1 4 5 3", "#5a7fb8", 1.700), "#fff3d6"), 30.500, 30.500, 180, 0.950)
    + put(quarterPizza([[8, 7, 20], [18, 6, -40], [7, 17, 70], [15, 14, 10]].map(([x, y, a]) => put(p("M-4 2L-1-4 5 2z", "#fff0b4"), x, y, a)).join(""), "#e99a2a"), 33.500, 30.500, 270, 0.950),

  // Folded half moon with a crimped edge, split and oozing.
  calzone:
    put(p("M-30 6C-32-14-16-25 0-25S32-14 30 6z", "#dc9440") + q("M-24-3c1-9 8-15 17-17-7 5-10 9-12 17-1 3-5 3-5 0z", "#fff", 0.400) + bits([[8, -19, 10], [20, -12, 40], [-20, -13, -40], [24, -2, 70]], 3, 1.700, "#a65f24")
      + p("M-31 5q3-5 7-1 3-5 8-1 3-5 8-1 3-5 8-1 3-5 8-1 3-5 8-1 3-5 8-1 4-4 7 1c2 6-3 9-6 8-3 4-7 4-9 2-3 4-7 4-9 1-3 4-7 4-9 1-3 3-7 3-9-1-3 3-7 2-8-2-3 1-6-1-4-4z", "#eab05c")
      + p("M-15-3C-13-13-3-17 7-15c6 2 8 7 7 12-7 5-22 6-29 0z", "#8f3a1a")
      + salami(-6, -7, 6) + salami(6, -8, 6.500) + p("M-15-4c4-4 7 1 11-2s7 2 10-1 7-1 8 3-3 4-3 9-1 9-4 9-3-4-3-8-4-3-4 1 0 14-4 14-3-8-3-13-4-2-4 1-5 2-5-3-2-6 1-10z", "#ffe594") + l("M-9-3q3-2 6 1M5-2q3-2 5 0", "#fff", 1.800), 32, 36, -8),

  // Avocado toast with a fried egg on it and bacon standing behind.
  avobreakfast:
    p("M5 22C2 12 9 7 18 7h28c10 0 16 6 13 15-1 3-3 4-3 7v24c0 4-2 6-5 6H13c-3 0-5-2-5-6V29c0-3-2-4-3-7z", "#c4762f") + q("M9 21c-2-7 3-11 10-11h26c8 0 12 4 10 11-1 3-3 4-3 8v23c0 2-1 3-3 3H15c-2 0-3-1-3-3V29c0-4-2-5-3-8z", CRUMB)
    + p("M12 21c-1-6 4-8 10-7 5-2 15-2 20 0 6-1 11 1 10 7-1 3-3 5-3 8v18c0 4-3 5-6 4-6 2-15 2-21 0-4 1-7-1-7-5V29c0-3-2-5-3-8z", "#9ccb45")
    + put(friedEgg, 5, -1, 0, 0.840) + put(crispBacon, 2.500, 25, -5, 0.880),
} as Record<string, S>;
