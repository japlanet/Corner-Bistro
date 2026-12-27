import { c, dots, e, INK, l, lemonSlice, ne, p, q, ringPath, tomatoSlice, type S } from "./kit.ts";

// The wider menu: sandwiches, wraps and burgers, pizzas, pastas and salads.

// -- colours -------------------------------------------------------------------
const BUN = "#d98f42", CRUST = "#cb7f34", CRUMB = "#fbe3b0", GREEN = "#83bf55", PALE = "#a9d873", MAYO = "#fff9ea", CHAR = "#74371a";
const CARROT = "#f58a2a", PINK = "#f7a09c", PATTY = "#7a3d22", KETCHUP = "#dc3420", MUSTARD = "#f7bf1c", CRISPY = "#eba236";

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
/** The same part several times: x, y, turn, size. */
const many = (s: S, pts: number[][]): S => pts.map(([x, y, a = 0, k = 1]) => put(s, x, y, a, k)).join("");
/** Cords: a dark line under each bright one. */
const cords = (paths: S[], f: S, d: S, sw = 3): S => paths.map(s => l(s, d, sw + 1.900) + l(s, f, sw)).join("");
/** Short loose strokes: herbs, seeds, sesame. */
const flecks = (pts: number[][], f = "#4f9a3c", sw = 2.200, len = 1.600): S => pts.map(([x, y, a = 30]) => put(l(`M-${len} 0h${len * 2}`, f, sw), x, y, a)).join("");
const plateAt = (y: number, rim: S, inner = "#fff", rx = 31, ry = 13): S => e(32, y, rx, ry, rim) + ne(32, y - 1, rx * 0.8, ry * 0.7, inner);
/** Deep bowl seen from above and in front; `behind` stands up at the back. */
const deep = (col: S, inside: S, top: S, behind = "", rim = "#fff6e6"): S =>
  behind + p("M3 32c0 17 11 27 21 27h16c10 0 21-10 21-27z", col) + q("M9 41c1 8 6 12 12 14-9-1-14-7-14-14z", "#fff", 0.350) + e(32, 32, 29, 12, rim) + ne(32, 32.600, 25, 9.400, inside) + top;

// -- parts, each drawn round 0,0 ---------------------------------------------------
/** An upright slice of bread facing us. */
const toast = (f = CRUST, crumb = CRUMB): S => p("M-19 19c1-9 0-13-1-18-8-4-6-19 6-20h28c12 1 14 16 6 20-1 5-2 9-1 18 0 2-38 2-38 0z", f) + q("M-15.500 16c.6-8 0-12-1-17-7-3-5-14 4-14.500h25c9 .5 11 11.500 4 14.500-1 5-1.600 9-1 17z", crumb);
/** A slice of bread lying down, W wide. */
const slab = (x: number, y: number, W: number, h: number, f = CRUST, crumb = CRUMB): S =>
  p(`M${x - W / 2} ${y}h${W}v${h - 4}c0 3-2 4-4 4h-${W - 8}c-2 0-4-1-4-4z`, f) + l(`M${x - W / 2 + 4} ${y + h / 2}h${W - 8}`, crumb, h * 0.42);
const cuke = e(0, 0, 8, 8, "#4d9a3c") + ne(0, 0, 6.200, 6.200, "#e3f5bb") + dots([[-2.300, -1.800], [2.300, -1.800], [-2.300, 2], [2.300, 2]], 1, "#93c766");
const basil = p("M0-11C8-7 9 5 0 11-9 5-8-7 0-11z", "#4fa53d") + l("M0 -7L0 8", "#2c6d2e", 1.600);
const mintSprig = [-62, 62, 0].map(a => put(p("M0 1C-7-3-6-11 0-15 6-11 7-3 0 1z", a ? "#46a04a" : "#62bb58") + l("M0 -2L0 -10", "#2c7440", 1.200), 0, 0, a)).join("");
const frill = (f: S): S => p("M-10 9c-6-3-6-9-2-12-3-5 2-10 6-9 2-5 9-5 11 0 5-1 9 4 6 9 4 3 4 9-2 12z", f) + l("M0 8L0 -7M0 2l-6-5M0 2l6-5", "#4f8f35", 1.400);
/** A long crisp lettuce leaf with a pale rib. */
const cos = (f = "#74b944"): S => p("M-3 14C-10 9-13 2-10-4-13-9-8-14-6-16-4-21 4-21 6-16 9-14 13-9 10-4 13 2 10 9 3 14z", f) + q("M-2.500 14C-2 4-1.500-4 0-12 1.500-4 2 4 2.500 14z", "#e9f6c4") + l("M-1-1l-5-4M1-1l5-4M-1.500 6l-5-3M1.500 6l5-3", "#e0f2b4", 1.500);
/** A strip of grilled chicken. */
const strip = p("M-12 2C-13-4-8-7-2-7 5-8 12-5 12 0 12 6 6 7 0 7-6 8-11 7-12 2z", "#f5c67c") + l("M-7 4l3-9M-1 5l3-10M5 4l3-8", CHAR, 2.600);
const prawn = p("M11-14C-2-24-20-14-18 3-17 13-9 18 3 17L3 7C-3 7-7 4-6-1-5-8 5-10 11-5 15-3 16-10 11-14z", "#ff8f68") + p("M1 16L11 11 12 16 18 20 10 21 6 25z", "#e2452a") + l("M2-17L0-9M-10-13L-5-6M-17-2l10 2M-14 10l8-5", "#ffe4d6", 2.400) + dots([[9, -11]], 1.700, INK);
/** A crab's claw, pincers up. */
const claw = p("M-5 16c0-4-1-7-3-10C-16-1-16-15-5-23c1 6 2 10 6 14 1-6 6-11 13-11C18-9 12 2 5 6c0 4 1 7 3 10z", "#ee4f30") + l("M-6 7c4 2 7 2 11 0", "#a52c20", 2.400) + l("M-10-6c0-4 1-7 3-10", "#ffc2ac", 2.600, 0.800);
/** Loose crab meat: white with red edges. */
const crabMeat = p("M-9 2C-11-3-5-7 0-6 6-8 11-3 9 2 7 7-7 7-9 2z", "#fff6ee") + l("M-6-2C-3-5 3-5 7-2", "#f26a45", 3) + l("M-4 2q4-2 8 0", "#f6b49c", 1.700);
const falafelBall = p("M-11 0c-1-5 2-9 6-10 4-2 9-1 12 2 4 3 5 8 3 12-2 5-7 7-12 6-5 0-9-4-9-10z", "#b06a26") + l("M-6-4l2-1M1-7l2 1M6-2l1 2M-2 0l2 1M-6 4l2 1M3 5l2-1", "#6f3a10", 2) + l("M-7-3c1-3 3-4 5-5", "#ffd894", 2, 0.800);
const falafelHalf = p("M-11-1C-12-7-6-11 0-11 7-11 12-6 11 0 11 7 6 11 0 11-7 11-11 6-11-1z", "#9c5818") + q("M-8 0c-1-4 1-7 3-6 1-3 4-1 6-3 2 1 3 3 5 3 2 3 1 5 2 8-2 2-2 5-5 5-2 2-5 0-7 1-3-1-4-4-4-8z", "#8aa53a") + l("M-4-3l1.500 1M1-5l1 1.500M4 0l-1 1.500M-1 1l1.500 1M-4 4l1-1M2 5l1.500-.5", "#55702a", 2) + l("M-1-2.500h1M4-3h.5M-5 1h.5M1 3h.5", "#dbe0a0", 1.900);
/** A brown mushroom cut through the middle. */
const mush = p("M-12 0C-12-8-6-12 0-12S12-8 12 0C12 5 6 4 4 2 4 6 5 8 5 10 2 13-2 13-5 10-5 8-4 6-4 2-6 4-12 5-12 0z", "#fdeac6") + l("M-11 0C-11-7-5-10.800 0-10.800S11-7 11 0", "#a05f2f", 3.200) + l("M-7 1c1-4 5-3 5 0M7 1c-1-4-5-3-5 0", "#9c6a3c", 1.700);
/** Half a boiled egg. */
const eggHalf = p("M0-10c6 0 9 6 9 11s-4 9-9 9-9-4-9-9 3-11 9-11z", "#fffdf6") + e(0, 2, 4.800, 4.800, "#fbb12a");
/** A wedge of apple, skin outwards (down). */
const appleSlice = p("M0-9C4-14 14-12 14-3 14 6 7 13 3 12.500 1 12-1 12-3 12.500-7 13-14 6-14-3-14-12-4-14 0-9z", "#d93432") + q("M0-5.500C4-10 11-9 11-2.500 11 5 6 10 3 9.500 1 9-1 9-3 9.500-6 10-11 5-11-2.500-11-9-4-10 0-5.500z", "#fff3cc") + l("M0-3c-4 1-4 7 0 8 4-1 4-7 0-8z", "#dcc48a", 1.500) + dots([[-1.500, 1.500], [1.500, 1.500]], 1.300, "#5b321e") + l("M0-9c0-3 1-4 3-6", "#6b4423", 2.600);
const walnut = p("M-9 0c-1-5 3-9 7-8 2-1 3-1 5 0 5-1 8 4 7 8 0 5-4 8-8 7-1 1-3 1-4 0-4 1-7-2-7-7z", "#c98d4c") + l("M0 -7L0 6M-5-3c2 0 3 1 3 3M5-3c-2 0-3 1-3 3M-5 3h2M5 3h-2", "#7a4a1e", 1.700);
const lime = (x: number, y: number, k = 1): S => c(x, y, 9 * k, "#6fb52c") + ne(x, y, 7 * k, 7 * k, "#e8f6b4") + l(`M${x} ${y - 5.800 * k}v${11.600 * k}M${x - 5 * k} ${y - 3 * k}l${10 * k} ${6 * k}M${x - 5 * k} ${y + 3 * k}l${10 * k} ${-6 * k}`, "#9ccf4c", 1.600);
const chilli = p("M-12-3c6 4 13 4 19-1 2-2 6 0 5 3C7 8-6 8-13-1c-1-1 0-3 1-2z", "#e0301f") + l("M11-3c2-1 3-3 3-5", "#4d8a35", 2.800);
/** Shreds of pulled pork filling a mound about 56 wide. */
const PORK = ["M-25 5c4-9 11-5 15-11", "M-18 9c3-9 9-5 13-14", "M-8 10c1-9 9-6 11-16", "M4 10c-1-8 8-7 8-15", "M14 9c0-7 8-6 7-13", "M23 7c1-5 4-6 2-11", "M-22-1c4 5 9 1 14 6", "M-3 0c5 4 9 0 13 5", "M10-3c4 4 8 1 12 4"];
/** A thick cooked patty lying on a table, 58 wide. */
const pattyDisc = p("M3 38C3 24 61 24 61 38v7C61 60 3 60 3 45z", "#5e2c18") + ne(32, 38, 27.500, 9.800, "#8f4a29") + dots([[12, 50], [22, 54], [34, 55], [45, 53], [55, 48]], 1.300, "#3f1b0e");
/** Baguette, open along the front, drawn level round 0,0 and 62 long. */
const subBack = p("M-31 2C-33-10-23-15-12-15L12-15C23-15 33-10 31 2z", CRUST) + q("M-27 2C-27-7-19-10.500-11-10.500L11-10.500C19-10.500 27-7 27 2z", CRUMB);
const subFront = p("M-32 1C-22 5 22 5 32 1 33 11 23 15 12 15L-12 15C-23 15-33 11-32 1z", BUN) + l("M-24 7l6 4M-10 8.500l6 4M4 8.500l6 4M18 7.500l5 3", "#fae0ac", 2.400);
/** Round pizza from above: crust, sauce. */
const base = (sauce: S, rim = "#d08a3e"): S => e(32, 32, 30.500, 30, rim) + ne(32, 32, 27.500, 27, "#f0bd74") + ne(32, 32, 24.500, 24, sauce) + l("M7 24c3-9 9-15 17-18", "#ffe6b0", 2.400, 0.800);
/** A ring of sweet pepper. */
const pepperRing = (f: S, d: S): S => { const s = "M0-7c3-4 9-2 9 3 3 4 0 10-5 9-2 4-7 4-9 0-5 1-8-5-4-9 0-5 6-7 9-3z"; return l(s, INK, 6.600) + l(s, f, 3.400) + l("M-6-2c1-2 2-3 4-3", d, 1.300); };

export default {
  // -- sandwiches ------------------------------------------------------------------------
  // Dark seeded bread cut square, the cut side full of cucumber, carrot and leaves.
  saladsandwich:
    slab(32, 52, 58, 9, "#8a5026", "#d9a868")
    + drape(1, 63, 49, [5, 7, 5, 7, 5, 7, 5], GREEN) + many(cuke, [[12, 42], [28, 42], [44, 42], [55, 43]].map(([x, y]) => [x, y, 0, 1.050]))
    + p("M2 35c2-7 58-7 60 0 0 4-5 5-9 3-4 3-8 3-12 0-4 3-8 3-12 0-4 3-9 3-12 0-5 2-15 2-15-3z", "#c95d12") + cords(["M5 35l11-4", "M14 37l10-6", "M25 36l11-4", "M36 37l9-6", "M46 36l11-4"], "#ff9a34", "#c95d12", 2.800)
    + drape(1, 63, 29, [4, 7, 4, 7, 4, 7, 4], PALE) + slab(32, 21, 58, 8, "#8a5026", "#d9a868")
    + p("M3 21L12 6c1-2 3-3 5-3h32c2 0 4 1 5 3l7 15z", "#a9672f") + flecks([[18, 9, 20], [29, 8, -30], [42, 9, 40], [14, 16, -20], [25, 16, 10], [36, 15, -40], [48, 16, 20]], "#ffe9ba", 2.300),

  // Open slice: crab heaped on leaves with a claw standing in it.
  crabsandwich:
    put(claw, 45, 18, 16, 1.050)
    + p("M2 41c0-6 7-9 14-9h32c8 0 14 3 14 9v6c0 7-6 11-14 11H16C8 58 2 54 2 47z", "#a9662a") + p("M2 41c0-6 7-9 14-9h32c8 0 14 3 14 9s-6 10-14 10H16C8 51 2 47 2 41z", CRUMB)
    + drape(4, 60, 38, [7, 9, 7, 9, 7, 9, 7], GREEN, 5)
    + many(crabMeat, [[14, 35, -8, 1.100], [48, 36, 10, 1.100], [22, 26, -14, 1.150], [40, 28, 12, 1.050], [31, 37, 0, 1.200]])
    + cords(["M13 27c4 6 7-2 11 5s7-2 11 5 7-3 11 4"], "#fffdf2", "#cfae7a", 3.200),

  // Seared tuna, pink inside, sliced and stacked between crusty bread.
  tunasandwich:
    slab(32, 52, 56, 9) + many(cuke, [[11, 47], [25, 48], [39, 48], [53, 47]].map(([x, y]) => [x, y, 0, 0.950]))
    + drape(4, 60, 43, [3, 7, 4, 8, 3, 6], MAYO, 1)
    + [12, 25, 38, 51].map((x, i) => put(p("M-9 9L-7-9C-6-11 7-12 9-9L8 8C7 11-8 12-9 9z", "#6e4a3c") + q("M-6 7L-4.500-6.500C-4-8 5-8.500 6-7L5.200 6C4-8-5 8-6 7z", "#e8506a") + q("M-6 7L-4.500-6.500C-4-8 5-8.500 6-7L5.200 6C4 8-5 8.500-6 7z", "#e4536c") + l("M-2-4l-1 8M2-4l-.5 8", "#f9a9b4", 1.700), x, 32 + (i % 2), 10)).join("")
    + put(slab(0, 0, 54, 9) + p("M-27-1C-26-9-18-12-10-12L10-12C18-12 26-9 27-1z", "#dd9a4a") + l("M-14-8l5 4M-2-9l5 4M10-8l5 4", "#fae0ac", 2.600), 33, 17, -7),

  // Two white-bread triangles, egg filling bursting out, half an egg in front.
  eggsandwich:
    [[24, 24, 0.780], [40, 38, 0.860]].map(([x, y, k]) => put(p("M-29 10h58v4c0 2-1 3-3 3h-52c-2 0-3-1-3-3z", "#f6d59a")
      + p("M-30 3C-29-3 29-3 30 3c1 5-3 8-6 6-2 4-7 4-9 1-3 4-8 3-10 0-3 4-8 4-10 0-3 3-8 3-10 0-3 3-7 2-8-1-4 1-8-2-7-6z", "#ffd44a") + dots([[-21, 4], [-2, 5], [17, 4]], 3, "#fffdf6") + dots([[-11, 5], [8, 5], [25, 4]], 1.400, "#fff3b4")
      + p("M-29-5h58v4c0 2-1 3-3 3h-52c-2 0-3-1-3-3z", "#f6d59a") + p("M-29-5L-3-25c2-1.500 4-1.500 6 0L29-5z", "#fffaf0") + l("M-24-6.500L-2-23c1-.8 3-.8 4 0L24-6.500", "#e0a052", 2.200), x, y, 0, k, k * 1.150)).join("")
    + put(eggHalf, 14, 50, -14, 1.150),

  // Folds of ham and a zigzag of mustard, the top slice leaning behind.
  hamsandwich:
    put(toast(), 33, 21, 5, 1.120, 1)
    + slab(32, 50, 60, 10)
    + [[13, 43, -8], [51, 43, 8], [32, 41, 0]].map(([x, y, a]) => put(p("M-14 9C-17-3-9-11 0-10 10-11 17-3 14 9 8 12-8 12-14 9z", PINK) + l("M-13 6C-14-3-8-8.500 0-8 8-8.500 14-3 13 6", "#fff0ea", 2.600) + l("M-6 7c-1-6 2-8 6-8s7 2 6 8", "#dc6a6c", 2.200), x, y, a)).join("")
    + cords(["M4 45c3-9 8-9 10-2s8 6 10-2 8-8 10 0 8 7 10-1 7-7 10 1"], "#ffcb22", "#b97a0a", 3.800),

  // Deli tower: far more pastrami than bread.
  pastramisandwich:
    slab(32, 55, 50, 8, "#6e3d1e", "#c08a54") + many(cuke.replaceAll("#4d9a3c", "#5f7d1e").replaceAll("#e3f5bb", "#c3cf5a").replaceAll("#93c766", "#7f9430"), [[14, 51, 0, 0.900], [32, 52, 0, 0.900], [50, 51, 0, 0.900]])
    + [46, 39, 32, 25].map((y, i) => put(p("M-28 0C-29-6-22-7-17-4-13-8-6-7-3-4 1-8 8-7 11-4 16-8 28-7 28 0 28 6 20 6 15 3 11 7 4 7 1 3-3 7-10 7-13 3-18 7-27 6-28 0z", i % 2 ? "#c94a4a" : "#b53d42") + l("M-25 0c3-3 7 2 12-1s8 2 14-1 9 2 14-1 7 1 10 1", "#f39a90", 2.200), 32 + (i % 2 ? 1.500 : -1.500), y)).join("")
    + drape(9, 56, 20, [5, 12, 4, 7, 14, 5], MUSTARD, 1)
    + p("M8 20C6 8 18 5 32 5s26 3 24 15c0 2-48 2-48 0z", "#8a4f26") + l("M17 14c5-4 11-4 16-1s9 2 14-1", "#4f2a14", 2.400) + flecks([[19, 9, -20], [31, 8, 10], [44, 10, 20]], "#f0cf98", 2)
    + l("M32 6L32 -7", "#a87738", 2.600) + p("M32-14c5 0 6 4 6 8s-2 8-6 8-6-4-6-8 1-8 6-8z", "#7f9a2c") + l("M30-9v5", "#d3e07a", 1.800),

  // -- from the grill, fryer and slow cooker -------------------------------------------------
  // One breast under two rashers.
  chickbacon:
    put(p("M-29 2C-30-14-17-22-4-20 9-19 17-11 22-3 26 4 32 10 29 15 25 19 18 15 11 17 4 20-2 21-9 20-22 17-29 11-29 2z", "#eda954") + q("M-23 0c1-8 8-13 18-13-7 4-11 8-14 14-1 3-4 2-4-1z", "#fff", 0.450) + l("M-22-10l8 24M22 0l3 9", "#6b3012", 3.400), 32, 33, -6, 1.020)
    + put(rasher(-20, 20, -5, 7, 4, 10, "#b02f22"), 25, 32, 68, 1.050) + put(rasher(-19, 19, -5, 7, 4, 10, "#b02f22"), 43, 33, 68, 1),

  // Beef patty with bacon crossed on top.
  baconpatty:
    p("M2 37C2 19 62 19 62 37v10C62 64 2 64 2 47z", "#5e2c18") + ne(32, 36.500, 28.500, 12, "#96502d") + dots([[10, 51], [21, 56], [33, 57], [45, 55], [55, 50]], 1.400, "#3a180b")
    + [[32, 33, 22], [32, 32, -22]].map(([x, y, a]) => put(rasher(-28, 28, -5.500, 6, 4, 11, "#d2453a") + rasher(-28, 28, -1, 6, 4, 0.010, "#d2453a").replace(/<path[^>]*stroke="#4a2c22"[^>]*>/, ""), x, y, a)).join(""),

  // Beef patty under a heap of sliced mushrooms.
  mushpatty:
    p("M2 37C2 19 62 19 62 37v10C62 64 2 64 2 47z", "#5e2c18") + ne(32, 36.500, 28.500, 12, "#96502d") + l("M49 28l6 6M8 38l8 6", "#4a2010", 3.200) + dots([[10, 51], [21, 56], [33, 57], [45, 55], [55, 50]], 1.400, "#3a180b")
    + many(mush, [[34, 18, 10, 1.120], [18, 30, -30, 1.080], [42, 35, 24, 1.120]]) + flecks([[28, 44, 20], [53, 41, -30], [10, 33, 40]], "#5fae45", 2.600),

  // Chop on the bone, dark and shiny, sesame and spring onion.
  grilledpork:
    plateAt(47, "#4f9aa0")
    + p("M12 21L6 11C2 11 0 6 4 4c1-4 7-4 8 0 4 0 5 5 1 7l8 11z", "#fff8e6")
    + p("M5 36C2 24 11 15 24 14 32 13 37 17 44 16 55 15 63 22 62 33 61 45 50 52 38 50 30 49 24 51 17 49 10 47 6 43 5 36z", "#a8481a") + l("M8 31C10 21 17 17.500 25 17 33 17 38 20.500 45 19.500 53 19 59 24 59 32", "#ffd79c", 4) + q("M14 36c1-6 6-10 12-10-4 3-7 6-8 10-1 3-4 3-4 0z", "#ffc27c", 0.800)
    + l("M20 45L31 24M31 46L42 25M43 46L52 27", "#4a1a0a", 3.600)
    + flecks([[25, 27, 20], [27, 42, -30], [38, 30, 40], [47, 44, 0], [55, 36, 60], [37, 42, 10], [15, 42, 30]], "#fff3cf", 2.600, 1.300) + many(ne(0, 0, 3.400, 2.800, "#6db83c") + ne(0, 0, 1.300, 1, "#eaf7cc"), [[12, 52], [21, 56], [54, 53], [45, 57]]),

  // Golden balls in a heap, one broken open to show the green.
  falafel:
    plateAt(49, "#2f8f8a") + many(falafelBall, [[13, 40, 0, 1.050], [52, 40, 120, 1.050], [21, 23, 60, 1.050], [43, 23, 200, 1.050], [32, 10, 20, 1.050]]) + put(falafelHalf, 32, 41, 0, 1.250),

  // Crock of dark sauced shreds with a bone and a fork standing in it.
  pulledpork:
    put(l("M0 0L0 -24", "#7f8f96", 5) + l("M0 0L0 -24", "#eef4f6", 2.800) + p("M-5 4v-9c0-4 10-4 10 0v9z", "#dfe9ec"), 47, 18, 26)
    + p("M10 20L5 9C1 9 0 4 4 2c1-4 7-4 8 0 4 0 5 5 1 6l6 12z", "#fff6e2")
    + put(p("M-27 8C-28-5-18-15-8-15-3-20 7-20 11-15 22-14 28-4 27 8z", "#8a3216") + cords(PORK, "#e08a4c", "#8a3216", 3), 32, 30, 0, 1, 1.050)
    + p("M3 36h58l-4 17c-1 6-6 6-9 6H16c-3 0-8 0-9-6z", "#c9473a") + p("M1 34h62v5c0 2-1 3-3 3H4c-2 0-3-1-3-3z", "#e0604e") + q("M10 46c1 5 3 8 6 10-1-3-2-6-2-10z", "#fff", 0.400)
    + p("M20 34c0 5 1 12 4 12s2-6 4-6 2 3 4 3 3-5 3-9z", "#6e1f12"),

  // -- wraps --------------------------------------------------------------------------------
  // One wrap cut on the slant, both halves showing chicken and leaves.
  caesarwrap:
    [[20, 24, -26], [40, 35, 20]].map(([x, y, a]) => put(
      p("M-13-8L-12 24C-12 31 12 31 12 24L13-8z", "#f4d9a2") + flecks([[-7, 8, 60], [4, 14, 20], [-4, 20, -20], [7, 23, 50]], "#c98d3e", 3, 1.300) + l("M9 6c0 8-1 13-3 19", "#d9b06c", 1.800)
      + p("M-14-10c-2-4 1-7 4-7 1-4 6-5 8-2 3-3 8-2 9 1 4-1 8 2 7 6z", "#7cc244")
      + e(0, -7, 14, 9, "#fbe9c4") + ne(0, -7, 11, 6.600, "#6cb33c") + ne(-7, -7, 3, 4, "#b4e07a")
      + p("M-5-6c-1-5 5-8 10-7 5 1 6 6 3 9-4 3-12 3-13-2z", "#fff0cc") + l("M-1-3l3-7M4-3l3-7", "#a55a26", 2.200)
      + l("M-9-3.500c3 3 6 3 9 2", "#fffdf0", 2.600), x, y, a, 1.350, 1.080)).join(""),

  // Two soft tacos, each with a whole little battered fish.
  fishtacos:
    [[42, 22, 8], [23, 36, -6]].map(([x, y, a]) => put(
      p("M-24 12C-25-8-12-20 2-20S27-8 25 11z", "#e2ab56")
      + p("M-21-7C-19-17-6-21 5-17L13-13 22-22c3 0 4 3 3 5L22-8l5 8c0 3-2 4-5 3L13-3C6 2-4 4-12 2-18 1-22-2-21-7z", CRISPY) + l("M-13-10q3-3 6 0M-3-12q3-3 6 0M4-6q3 2 5 0", "#a9611a", 2) + l("M-17-9c2-3 4-4 7-5", "#ffe6ac", 2.200)
      + drape(-25, 25, 1, [6, 6, 6, 6, 6, 6], "#8ed052", 3)
      + cords(["M-15 1c3-5 5-1 8-6s5 1 8-4 5 0 8-3"], "#fffdf2", "#c9a878", 3)
      + p("M-26 9C-24 3-14 5-2 7S22 7 26 9C24 22 12 26-1 26S-25 22-26 9z", "#f7d68e") + flecks([[-14, 14, 20], [2, 17, -30], [14, 14, 40], [-4, 22, 0]], "#c98d3e", 3, 1.400), x, y, a, 0.950)).join("")
    + lemonSlice(53, 52, 1),

  // Falafel heaped out of a wrap in checked paper.
  falafelwrap:
    put(
      p("M-23-4C-26-16-14-20 0-20S26-16 23-4L16 6h-32z", "#e2b26a")
      + put(cuke, -19, -12, 0, 1) + put(cuke, 19, -12, 0, 1)
      + many(falafelBall, [[0, -19, 40, 1], [-10, -8, 0, 1.050], [11, -7, 90, 1.050]])
      + cords(["M-19-4c4 6 7-4 12 1s6-6 11 0 7-4 14 0"], "#fffdf6", "#bfa98a", 4)
      + p("M-24-1C-16 6 16 6 24-1 23 12 19 22 15 31c-1 3-29 3-30 0C-19 22-23 12-24-1z", "#f6dba2") + flecks([[-14, 7, 20], [12, 6, -20]], "#c98d3e", 3, 1.400)
      + p("M-23 10l8-3 8 4 7-4 7 4 8-4 8 3C21 18 18 26 15 32c-1 3-29 3-30 0-3-6-6-14-8-22z", "#fffaf0") + l("M-20 18h40M-17 26h34M-10 11l3 23M0 10v24M10 11l-3 23", "#d8483c", 2.400), 32, 29, -12, 0.980),

  // -- burgers and baguettes -------------------------------------------------------------------
  // Red bean patty with whole beans showing, a chilli on the lid.
  beanburger:
    put(chilli, 33, 5, -14, 1.150) + heel(32, 53, 50, 9) + drape(3, 61, 49, [5, 8, 5, 8, 5, 8, 5], GREEN)
    + p("M3 41c-2-6 3-10 9-10h40c6 0 11 4 9 10 1 7-4 10-9 10H12c-6 0-10-3-9-10z", "#d06a2c")
    + [[12, 40, 20], [27, 44, -10], [42, 40, 15], [54, 44, -30]].map(([x, y, a]) => put(p("M-6 0c0-5 4-6 7-4 4-1 6 1 5 5-1 4-5 5-7 3-3 0-5-1-5-4z", "#8c1f24") + l("M-3-1c1-1 2-2 3-1.500", "#ffb0a4", 1.500), x, y, a)).join("")
    + dots([[20, 37], [34, 37], [49, 47], [19, 47], [35, 48]], 1.500, "#ffd35c")
    + drape(6, 58, 31, [4, 9, 4, 6, 12, 4], KETCHUP, 1) + dome(32, 29, 52, 19),

  // Lid tipped back from a slab of melting blue cheese.
  bluecheeseburger:
    heel(32, 55, 54, 9) + p("M2 49c-1-5 5-7 9-7h42c4 0 10 2 9 7s-5 7-9 7H11c-4 0-10-2-9-7z", PATTY)
    + drape(2, 62, 35, [15, 20, 11, 17, 10, 21, 13], "#fff3cf", 3)
    + [[8, 40, 2.6, 1.6], [12, 44, 1.2, 1], [17, 38, 1.4, 1], [20, 46, 1.6, 2.6], [26, 40, 2.8, 1.7], [31, 38, 1, 0.9], [33, 43, 1.5, 2.4], [39, 39, 1.6, 1.2], [45, 41, 2.8, 1.5], [47, 46, 1.2, 2], [54, 39, 1.3, 1.1], [57, 43, 1.4, 2.2], [10, 48, 1, 1.5]].map(([x, y, a, b]) => ne(x, y, a, b, "#5f8aa3")).join("")
    + dome(32, 32, 50, 18, "#c4762f", false)
    + put(p("M-14 2L8-9C13-8 15-4 15 1L-14 4z", "#fff9e2") + p("M-14 3L15 0v9c0 1-1 2-2 2l-25 2c-1 0-2-1-2-2z", "#fff0c2") + [[-9, 8, 1.9, 1.4], [-4, 7, 1, 0.9], [1, 8, 2.4, 1.5], [7, 5, 1.2, 1.4], [11, 6, 1.7, 1.2], [2, -3, 2.4, 1.1], [8, -4, 1.1, 0.8]].map(([x, y, a, b]) => ne(x, y, a, b, "#5f8aa3")).join(""), 32, 6, 2, 1.050),

  // Glossy plain bun, dark pork, apple slices fanned out of the front.
  pulledporkbun:
    heel(32, 55, 52, 9, "#b86a2c")
    + many(appleSlice, [[14, 46, -12, 0.920], [50, 46, 12, 0.920], [32, 47, 0, 0.960]])
    + put(p("M-29 2C-30-7-22-12-15-11-5-14 8-14 16-11 24-12 30-6 29 2 26 9-26 9-29 2z", "#8a3216") + cords(PORK.map(d => d), "#df8648", "#8a3216", 3), 32, 31, 0, 1.030, 0.850)
    + dome(32, 23, 50, 21, "#b86a2c", false),

  // Long roll: dark pork, carrot strings, cucumber.
  banhmi:
    put(subBack + many(cuke, [[-22, -9, 0, 1], [-7, -11, 0, 1], [8, -11, 0, 1], [23, -8, 0, 1]])
      + [-18, 1, 20].map(x => put(p("M-12 6L-8-6C-7-8 11-9 12-6L11 6z", "#8a3a16") + l("M-7-5.500L10-6", "#ffd3a0", 2.600) + l("M-3-2l-2 6M4-2l-2 6", "#4a1a0a", 2.400), x, -3, 0)).join("")
      + l("M-28 3L-14-1M-20 5L-4-1M-9 5L6 0M3 5L17 0M13 5L28-1", INK, 5.600) + l("M-28 3L-14-1M-20 5L-4-1M-9 5L6 0M3 5L17 0M13 5L28-1", "#ff9422", 3.600)
      + put(subFront, 0, 3) + many(basil, [[-30, -5, -60, 0.650], [31, -6, 60, 0.650]]), 32, 33, -24, 1, 1.250),

  // Long roll the other way: ham ribbons, white cheese rounds, basil.
  prosciuttobaguette:
    put(subBack + [-19, 0, 19].map(x => e(x, -6, 9.500, 9, "#fffdf6") + ne(x - 2, -9, 3.500, 2, "#e8ecec")).join("")
      + many(basil, [[-10, -11, -20, 0.950], [10, -11, 24, 0.950]])
      + [-20, -1, 18].map(x => put(p("M-11 5C-14-3-8-7-3-4 0-9 7-8 9-3 14-3 14 5 9 7 5 11-7 11-11 5z", "#d9566a") + l("M-9 2c3-4 6 1 9-2s6 1 9-1", "#ffd9d6", 2.600), x + 1, 2)).join("")
      + subFront, 32, 33, 20, 1, 1.200),

  // -- pizzas ---------------------------------------------------------------------------------
  // Prawns and squid rings on plain red sauce.
  seafoodpizza:
    base("#c22f1c")
    + many(p(ringPath(0, 0, 8.500, 8, 3.600, 3.300), "#fff3ea", 'fill-rule="evenodd"') + l("M-5-4c1-1 3-2 5-2", "#e8cbd0", 1.400), [[32, 13], [14, 40], [50, 41]])
    + many(prawn, [[19, 24, -16, 0.620], [46, 25, 20, 0.620], [32, 46, 0, 0.660]]) + flecks([[32, 28, 30], [22, 52, 60], [46, 53, -10], [55, 31, 50], [9, 30, 80]], "#6cc04a", 3, 1.800),

  // Bright pepper rings on melted cheese.
  vegpizza:
    base("#d93f25") + ne(32, 32, 22.500, 22, "#fcd052")
    + put(pepperRing("#f03a24", "#ffc0b0"), 21, 21, 10, 1) + put(pepperRing("#6cc035", "#e2f7c0"), 44, 24, 60, 1) + put(pepperRing("#ff9416", "#ffe3b0"), 23, 44, 120, 1) + put(pepperRing("#f03a24", "#ffc0b0"), 44, 45, 200, 0.900) + dots([[33, 34], [33, 13], [12, 33], [52, 35], [33, 51]], 1.900, "#33241f"),

  // Oval flatbread on a paddle: cheese rounds, purple onion, honey.
  goatpizza:
    p("M30 6C38 5 44 8 50 13 56 18 59 26 58 34 58 42 54 50 48 55 42 60 36 61 29 61 20 61 13 58 8 52 3 46 1 39 2 31 3 23 7 17 13 12 18 8 24 6 30 6z", "#d08e40") + ne(30, 33.500, 23, 22.500, "#f8cd6c") + dots([[8, 20], [4, 40], [45, 56], [20, 9], [18, 57], [56, 42]], 2.400, "#7d3f18")
    + many(l("M-8 4C-9-6 9-6 8 4", INK, 5.200) + l("M-8 4C-9-6 9-6 8 4", "#b0509c", 2.900), [[30, 17, 10, 0.900], [12, 37, -60, 1], [45, 46, 130, 1], [31, 40, 200, 0.850]])
    + many(e(0, 0, 9, 8.500, "#dcd5c2") + ne(0, 0, 6.800, 6.300, "#fffef8"), [[18, 24], [44, 31], [25, 50]])
    + cords(["M47 17C40 22 38 24 34 25S27 33 24 34 17 40 13 45"], "#ffa412", "#a85c04", 3)
    + put(l("M0-6L0-26", "#8a5a2b", 5) + l("M0-6L0-26", "#d9a25e", 3) + e(0, 0, 7, 8.500, "#f2a92e") + l("M-6-3h12M-7 0.500h14M-6 4h12", "#8a5a2b", 1.700), 48, 16, 46, 0.900),

  // -- pastas --------------------------------------------------------------------------------
  // Twirled nest with three prawns on it.
  prawnlinguine:
    plateAt(49, "#3f78b5") + p("M6 47C4 34 14 18 32 18s28 16 26 29c-2 9-50 9-52 0z", "#e0a83c")
    + cords(["M8 44c8-14 40-16 48-1", "M10 50c12 5 32 5 44-1", "M12 33c9-9 30-10 40-1", "M18 41c9-6 20-5 28 0", "M16 25c8-6 24-6 32 0", "M20 48c8-4 18-4 26 1"], "#ffe594", "#c98a28", 3.200)
    + put(prawn, 21, 27, -14, 0.850) + put(prawn, 45, 34, 16, 0.850) + put(p("M-5 3C-6-2-2-6 1-7 5-5 6 0 5 3 3 6-3 6-5 3z", "#fffaf0"), 22, 48, 20) + flecks([[32, 47, 20], [40, 51, -30], [34, 22, 50], [11, 45, 60], [55, 49, -40]], "#4f9a3c", 2.800, 1.800),

  // Tubes in cream with brown mushrooms.
  mushpasta:
    p("M3 34c0 15 10 24 20 24h18c10 0 20-9 20-24z", "#d9743a") + q("M9 43c1 7 6 11 12 12-9-1-14-6-14-12z", "#fff", 0.350) + e(32, 34, 30, 13, "#fff6e6") + p("M7 35C6 20 18 11 32 11s26 9 25 24c-6 11-44 11-50 0z", "#e6bf74")
    + cords(["M10 33C14 18 26 14 38 15", "M12 38C16 24 30 19 46 20", "M20 41C24 30 36 24 53 28", "M32 42C36 35 44 32 54 35"], "#fff0c0", "#bd8a3a", 5)
    + many(mush, [[21, 18, -20, 1.080], [43, 36, 14, 1.180]]) + l("M12 40c4 4 7-1 11 2M46 41c3 1 4-2 7-2", "#fffdf4", 3.400) + flecks([[36, 21, 20], [25, 35, -30], [14, 32, 50], [48, 23, -40]], "#4f9a3c", 2.800, 1.800),

  // Red spaghetti with two claws standing up and a chilli across it.
  crabpasta:
    put(claw, 48, 17, 24, 1.100) + plateAt(50, "#4aa3a0") + p("M5 48C3 34 12 20 28 20s30 14 30 28c-2 9-51 9-53 0z", "#d2581c")
    + cords(["M7 45c8-14 40-16 49-1", "M9 51c12 5 34 5 45-1", "M11 34c9-10 28-11 38-1", "M17 42c9-6 20-5 28 0", "M15 26c7-6 18-6 26 0", "M19 49c8-4 18-4 26 1"], "#ffb052", "#b8430f", 3.300)
    + put(crabMeat, 43, 39, 14, 1.100) + put(chilli, 23, 33, -18, 1.250) + flecks([[30, 45, 20], [40, 49, -30], [12, 47, 50], [53, 48, 10], [33, 26, 40]], "#4f9a3c", 2.800, 1.800),

  // -- salads --------------------------------------------------------------------------------
  // Bowl from above in four bright quarters.
  rainbowsalad:
    e(32, 32, 30.500, 30, "#f7f2e6") + ne(32, 32, 26, 25.500, "#7fbd4f")
    + tomatoSlice(24, 13, 7.500) + tomatoSlice(12.500, 24, 7.500) + tomatoSlice(25, 26, 7.500)
    + many(cuke, [[43, 14, 0, 0.950], [52, 25, 0, 0.950], [40, 26, 0, 0.950]])
    + many(p("M-10-2.500h20v5h-20z", CARROT), [[40, 50, 40], [47, 45, 40], [51, 37, 40], [40, 41, 40]])
    + many(e(0, 0, 7.500, 7.500, "#e0326c") + ne(0, 0, 5.600, 5.600, "#fff6f6") + dots([[0, 0]], 1.500, "#f3c3d2"), [[13, 39, 0, 1], [22, 51, 0, 1], [26, 39, 0, 1]]),

  // Smooth swirl with a pool of oil and chickpeas.
  hummus:
    p("M3 34c0 15 10 24 20 24h18c10 0 20-9 20-24z", "#3f7fa8") + l("M8 45c10 7 38 7 48 0", "#ffd479", 2.600) + e(32, 30, 30, 18, "#fff6e6") + q("M6 30C6 19 16 14 32 14s26 5 26 16-12 14.500-26 14.500S6 41 6 30z", "#f3d6a2")
    + q("M13 31C13 23 22 19 33 19s19 5 19 11-9 11-20 11-19-4-19-10z", "#e2ae10") + q("M18 32C18 26 25 23 33 23s14 3 14 7-7 7-15 7-14-1-14-5z", "#f3d6a2") + l("M12 34c-1-9 9-15 21-15 12 0 20 5 19 11", "#fff6de", 2.600) + l("M22 32c2-5 9-6 14-5 6 1 6 5 2 6", "#c08f48", 2.600)
    + many(p("M-6 1c-1-5 3-7 6-6 4-2 8 2 6 6-1 6-11 6-12 0z", "#fff0c4") + l("M-1-4l1 3", "#a5742c", 1.700), [[16, 21, -20, 1.050], [28, 17, 10, 1.050], [47, 38, 30, 1.050]]) + put(basil, 45, 18, 64, 0.800) + flecks([[15, 37, 20], [26, 41, -10], [36, 41, 30], [54, 28, 60], [21, 42, 0]], "#d2402a", 3, 0.600),

  // Half an avocado filled with crab, a claw and lime.
  crabavo:
    put(claw, 49, 20, 34, 1.150)
    + p("M28 1C38 0 42 9 45 18 49 26 55 32 55 42 55 54 43 62 29 62S4 54 4 41C4 31 10 26 13 18 16 9 19 2 28 1z", "#3f6428") + q("M28 5C35 5 38 12 41 20 44 28 51 33 51 42 51 52 41 58 29 58S8 51 8 41C8 32 14 27 17 20 19 12 22 5 28 5z", "#a9cc4e") + q("M28 9C33 9 35 15 37 22 40 30 47 34 47 42 47 50 39 54.500 29 54.500S12 49 12 41C12 33 18 29 21 22 23 15 24 9 28 9z", "#f2f3ae")
    + many(crabMeat, [[21, 44, -14, 1.050], [38, 45, 12, 1.050], [29, 36, 0, 1.200]]) + flecks([[29, 45, 20], [22, 36, -40], [38, 37, 50]], "#4f9a3c", 2.800, 1.700) + lime(54, 54, 1),

  // Sticks of carrot, cucumber and celery standing behind the dip.
  hummusplate:
    many(p("M-4 18v-34c0-3 8-3 8 0v34z", CARROT) + l("M-1-13v16", "#ffc58a", 1.700), [[8, 26, -26], [18, 20, -12]])
    + many(p("M-4 18v-34h8v34z", "#e3f5bb") + p("M1.500 18v-34h3v34z", "#4d9a3c"), [[28, 18, -3], [38, 18, 6]])
    + many(p("M-4 18v-30c-4-4-3-8 0-9 1-3 5-3 6 0 4 1 4 6 2 9v30z", "#a9d46c") + l("M0 14v-24", "#6b9c3a", 1.600), [[48, 20, 16], [57, 26, 30]])
    + p("M5 38c0 12 9 20 18 20h18c9 0 18-8 18-20z", "#d9603a") + q("M11 45c1 6 5 9 10 10-7-1-12-5-12-10z", "#fff", 0.400) + e(32, 38, 28, 10.500, "#fff6e6") + ne(32, 38.500, 24, 8, "#ecc98a") + l("M15 39c2-5 12-7 21-6s12 5 6 7-14 1-12-2", "#c4924c", 2.600) + ne(33, 39, 6, 2.600, "#e0a10c") + dots([[20, 42], [46, 42], [42, 35]], 1.500, "#d2402a"),

  // Apple, walnuts and celery in a creamy heap.
  waldorf:
    deep("#8a62a8", "#fff6dc",
      p("M7 34C5 25 12 21 20 22 26 18 40 18 46 22 54 21 59 26 57 34 51 43 13 43 7 34z", "#fff6dc") + l("M13 31c4-4 8-1 11-3M42 36c4 1 7-1 9-3", "#e3cf9f", 2)
      + many(p("M-5-5C-2-7 2-7 5-5 7-1 7 3 5 6 2 3-2 3-5 6-7 3-7-1-5-5z", "#b4dc72") + l("M-3-2C-1-3 1-3 3-2", "#eef8cc", 1.600), [[14, 33, -20, 1], [36, 38, 10, 1], [52, 32, 40, 0.950]])
      + many(walnut, [[25, 36, -14, 1.150], [46, 29, 20, 1.150]]),
      put(p("M-5 18v-27c-6-2-5-10 0-10 1-5 7-5 9-1 5-1 6 6 2 9v29z", "#a9d46c") + l("M-1 14v-20M3 14v-20", "#6b9c3a", 1.600), 50, 13, 24)
      + put(appleSlice, 36, 15, 14, 1.100) + put(appleSlice, 18, 17, -16, 1.250)),

  // Tall leaves, chicken strips, croutons, dressing.
  caesarsalad:
    deep("#e6b84a", "#5fa03a",
      many(p("M-6-4L2-7 7-3 6 4-1 7-6 4z", "#f2c069") + l("M-6-4L-1-1 7-3M-1-1V6".replace("M-1-1V6", "M-1-1L-1 6"), "#b06f26", 1.600), [[12, 29, 0, 1], [53, 30, 10, 1], [33, 38, 0, 1.050]])
      + many(strip, [[23, 32, -16, 1.150], [43, 32, 12, 1.150]])
      + cords(["M10 37c4 5 7-4 11 1s7-5 11 0 7-4 11 1 7-3 10 0"], "#fffdf2", "#b9a878", 3),
      put(cos("#5fa838"), 14, 20, -32, 1.080) + put(cos("#5fa838"), 50, 20, 32, 1.080) + put(cos("#86c84f"), 24, 12, -10, 1.080) + put(cos("#86c84f"), 41, 12, 12, 1.080)),

  // Pink seared tuna fanned over leaves with egg and tomato.
  tunasalad:
    plateAt(42, "#4aa3a0", "#fff", 31, 20)
    + many(frill("#74b944"), [[12, 33, -50, 1.050], [23, 22, -16, 1.100], [43, 22, 20, 1.100], [54, 34, 50, 0.950]])
    + [22, 34, 46].map((x, i) => put(p("M-8 9C-10 0-8-10-1-13 6-14 9-6 9 1S5 13 0 13-7 13-8 9z", "#6e4a3c") + q("M-5 7C-6.500 0-5-6-.5-9.500 4.500-10 6 -4 6 1S3.500 10 0 10-4.500 10-5 7z", "#e4536c") + l("M-1.500-5v9M2.500-4v7", "#f9a9b4", 1.800), x, 27 + i * 2, 16, 1.150)).join("")
    + many(eggHalf, [[13, 46, -24, 1.050], [27, 52, -4, 1.050]]) + many(p("M-9 4C-10-7 10-7 9 4 5 9-5 9-9 4z", "#e4392a") + q("M-6 3.500C-5-2 5-2 6 3.500z", "#ff9d7c"), [[52, 46, -24, 0.950], [41, 53, 6, 0.950]]),

  // Clear rolls, prawn and leaf showing through.
  summerrolls:
    plateAt(48, "#e8705a")
    + [[33, 16, 0], [30, 31, 0], [35, 46, 0]].map(([x, y]) => put(
      p("M-23-9h42c8 0 8 18 0 18h-42c-7 0-7-18 0-18z", "#f3f6ea") + q("M-20-6h16v12h-16c-3 0-3-12 0-12z", "#8fcf6a", 0.750) + q("M10-6h6v12h-6z", "#8fcf6a", 0.700)
      + [-13, 1].map(u => l(`M${u - 4} 3c-3-7 4-10 9-7 3 2 3 7-1 8`, "#f4694a", 4.600) + l(`M${u - 3} 1c0-4 3-5 6-4`, "#ffd3c2", 1.800)).join("") + l("M-18-6.500h32", "#fff", 2.200, 0.900)
      + e(20, 0, 6, 9, "#fffdf6") + ne(20, -3.500, 2.900, 2.700, "#f4694a") + ne(20, 3, 3, 3, "#5fae3f") + ne(20.500, 3, 1.300, 1.300, "#e3f5bb"), x, y, -8)).join("")
    + put(mintSprig, 11, 58, -30, 0.900),

  // Watermelon wedges, white cheese cubes and mint.
  melonfeta:
    plateAt(48, "#6a86c4")
    + [[21, 27, -14], [43, 29, 16]].map(([x, y, a]) => put(p("M-18 12C-8 19 8 19 18 12L2-22c-1-2-3-2-4 0z", "#3f8f3a") + q("M-15.500 10C-7 15.500 7 15.500 15.500 10L14 7C6 12-6 12-14 7z", "#eaf5c4") + q("M-14 7.500C-6 12 6 12 14 7.500L1.500-19c-.8-1.500-2.200-1.500-3 0z", "#f0424c") + [[-1, -9], [-5, -1], [4, 0], [-8, 6], [0, 6], [8, 5]].map(([u, v]) => ne(u, v, 1.300, 2.100, "#3a1a1a")).join(""), x, y, a, 1.150)).join("")
    + many(p("M-7-3L1-6 8-3 8 5 0 8-7 5z", "#fffdf6") + l("M-7-3L0 0 8-3M0 0L0 8", "#c9cfc6", 1.500), [[14, 49, 0, 1.050], [49, 49, 0, 1.050], [32, 51, 0, 1.150]]) + put(mintSprig, 32, 40, 0, 0.950),
} as Record<string, S>;
