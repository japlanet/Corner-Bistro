import { c, dots, e, INK, l, lemonSlice, ne, p, q, r, steam, type S } from "./kit.ts";

// The wider menu: sharing boards, soups, vegetable dishes and more from the sea.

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
/** The same part several times: x, y, turn, size. */
const many = (s: S, pts: number[][]): S => pts.map(([x, y, a = 0, k = 1]) => put(s, x, y, a, k)).join("");
/** Cords: a dark line under each bright one. */
const cords = (paths: S[], f: S, d: S, sw = 3): S => paths.map(s => l(s, d, sw + 1.900) + l(s, f, sw)).join("");
/** Short loose strokes: herbs, seeds, spice. */
const flecks = (pts: number[][], f = "#4f9a3c", sw = 2.200, len = 1.600): S => pts.map(([x, y, a = 30]) => put(l(`M-${len} 0h${len * 2}`, f, sw), x, y, a)).join("");
const plateAt = (y: number, rim: S, inner = "#fff", rx = 31, ry = 13): S => e(32, y, rx, ry, rim) + ne(32, y - 1, rx * 0.8, ry * 0.7, inner);
/** Deep bowl seen from above and in front; `behind` stands up at the back. */
const deep = (col: S, inside: S, top: S, behind = "", rim = "#fff6e6"): S =>
  behind + p("M4 30c0 18 11 29 20 29h16c9 0 20-11 20-29z", col) + q("M10 40c1 8 6 12 12 15-9-1-14-8-14-15z", "#fff", 0.350) + e(32, 30, 28, 13.500, rim) + ne(32, 30.600, 24, 10.700, inside) + top;
/** Closed wavy outline through the points. */
const frilly = (pts: number[][]): S => `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}` + pts.map((a, i) => {
  const b = pts[(i + 1) % pts.length], d = (Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.56).toFixed(1);
  return `a${d} ${d} 0 0 1 ${(b[0] - a[0]).toFixed(1)} ${(b[1] - a[1]).toFixed(1)}`;
}).join("") + "z";
const ring = (x: number, y: number, k: number, n: number, ky = k): number[][] => Array.from({ length: n }, (_, i) => [x + k * Math.cos(i * 2 * Math.PI / n - 1.2), y + ky * Math.sin(i * 2 * Math.PI / n - 1.2)]);

// -- parts, each drawn round 0,0 ---------------------------------------------------
const CHAR = "#5a2a16", CARROT = "#f58a2a", BEET = "#7a1a42";
const beetSlice = e(0, 0, 10, 9.500, BEET) + ne(0, 0, 8, 7.500, "#c62f66") + l("M0 -4.600a4.600 4.600 0 1 0 .1 0", "#f08fb0", 1.900) + ne(0, 0, 1.800, 1.800, "#f08fb0");
const goatRound = p("M-11-2v6c0 7 22 7 22 0v-6z", "#ece4d0") + e(0, -2, 11, 6, "#fffdf4") + flecks([[-8, 4, 60], [0, 7, 20], [8, 4, -40], [-3, -3, 10], [4, -1, 60]], "#5f9e3f", 1.900, 0.800);
const walnut = p("M-9 0c-1-5 3-9 7-8 2-1 3-1 5 0 5-1 8 4 7 8 0 5-4 8-8 7-1 1-3 1-4 0-4 1-7-2-7-7z", "#c98d4c") + l("M0 -7L0 6M-5-3c2 0 3 1 3 3M5-3c-2 0-3 1-3 3M-5 3h2M5 3h-2", "#7a4a1e", 1.700);
/** Plain salad leaf, stalk down at 0,0. */
const leafUp = (f: S, rib = "#a9d57c"): S => p("M-2 2L-2-3C-12-5-14-15-9-22-6-27-3-29 0-30 3-29 6-27 9-22 14-15 12-5 2-3L2 2z", f) + l("M0 0L0-24M0-9l-6-5M0-9l6-5M0-16l-4-4M0-16l4-4", rib, 1.700);
const basil = p("M0-11C8-7 9 5 0 11-9 5-8-7 0-11z", "#4fa53d") + l("M0 -7L0 8", "#2c6d2e", 1.600);
const dill = l("M0 8L0-8M0 4l-5-4M0 4l5-4M0-1l-4-4M0-1l4-4M0-6l-2.500-3M0-6l2.500-3", "#3f8f34", 2);
/** Half a peach, cut side to us, the stone left in. */
const peachHalf = p("M0-13C3-17 15-15 16-2 17 9 8 16 0 16S-17 9-16-2C-15-15-3-17 0-13z", "#e2503f") + q("M0-10C3-13.500 12-12 13-2 14 7 7 13 0 13S-14 7-13-2C-12-12-3-13.500 0-10z", "#ffc04d") + ne(0, 1.500, 7.500, 8.500, "#f2703c") + p("M0-5C5-3 5 5 0 9-5 5-5-3 0-5z", "#8a4a2c", 'stroke-width="1.600"') + l("M0 -1L0 5", "#d59a68", 1.500) + l("M-10-3C-10-7-7-9-4-9", "#fff0b8", 2.200);
const hamRoll = p("M-18-9L18-9c8 0 8 19 0 19h-36z", "#fff3e4") + q("M-17-3.500L20-3.500c3 3 2 9-2 12.300h-35z", "#e2626f") + l("M-8 1L12 1M-4 5.500L15 5.500", "#ffc3b8", 1.900) + e(-18, 0.500, 7.500, 9.600, "#fff3e4") + l("M-18 1c-1-2 3-2 3 1 0 4-7 4-7-1 0-6 9-7 9 0", "#d44f5f", 2.200);
const greenOlive = e(0, 0, 7.500, 6.600, "#a3b93a") + ne(-2.500, -2.500, 2.200, 1.400, "#fff", 0.650) + ne(3.600, 0.800, 2.900, 3.200, "#5e7420") + ne(3.800, 0.800, 2, 2.300, "#ee3b28");
const blackOlive = e(0, 0, 7.500, 6.600, "#4a2f52") + ne(-2.500, -2.500, 2.200, 1.400, "#fff", 0.600) + ne(3.600, 0.800, 2.300, 2.700, "#1d1220");
const breadRound = e(0, 0, 10, 12, "#c27a34") + ne(0, 0, 7.700, 9.700, "#fbe3ae") + dots([[-2, -4], [3, 1], [-2, 4], [2, -6]], 1.100, "#dfb06a");
const falafelBall = p("M-11 0c-1-5 2-9 6-10 4-2 9-1 12 2 4 3 5 8 3 12-2 5-7 7-12 6-5 0-9-4-9-10z", "#b06a26") + l("M-6-4l2-1M1-7l2 1M6-2l1 2M-2 0l2 1M-6 4l2 1M3 5l2-1", "#6f3a10", 2) + l("M-7-3c1-3 3-4 5-5", "#ffd894", 2, 0.800);
const fetaCube = p("M-7-3L1-6 8-3 8 5 0 8-7 5z", "#fffdf6") + l("M-7-3L0 0 8-3M0 0L0 8", "#c3c9c0", 1.500);
const chilli = p("M-13-5c5-4 11-1 14 3 3 3 7 4 12 3-6 7-18 6-22-1-1-2-3-3-4-5z", "#e0301f") + q("M-7-4c4 0 6 4 10 6-5 0-8-2-10-6z", "#fff", 0.500) + l("M-13-5l-4-3", INK, 5) + l("M-13-5l-4-3", "#6fae4b", 3);
const chilliRing = e(0, 0, 4, 3.600, "#e0301f") + ne(0, 0, 1.900, 1.700, "#ffd9a0");
const kidneyBean = (f = "#a8262b"): S => p("M-14-3C-14-11-6-13 0-10 4-8 7-8 10-9 16-9 17-1 14 4 10 11 0 12-7 9-12 7-14 3-14-3z", f) + q("M-10-1c0-4 3-6 6-6-3 2-4 4-4 7 0 2-2 1-2-1z", "#fff", 0.600);
/** A bean baked in sauce. */
const saucyBean = p("M-7-1C-7-6-3-6.500 0-5 2-4 4-4.500 5-4.500 8-4 8 1 6 3 3 6-1 6-4 5-6 4-7 2-7-1z", "#f0914a") + ne(-3, -2, 2, 1.200, "#ffe3c0", 0.900);
const pea = c(0, 0, 5.500, "#8fd63f") + ne(-1.700, -1.900, 1.700, 1.300, "#fff", 0.850);
const cube = (f: S, top: S, side: S): S => p("M-7-3L-1-7 8-5 8 3 2 7-7 5z", f) + q("M-6-3L-1-6 7-4.500 2-1.500z", top) + q("M2-1L7.200-4 7.200 2.600 2 6z", side);
const cauliFloret = p("M-4 2h8l1 9c-2 3-8 3-10 0z", "#e3efb4") + p(frilly(ring(0, -2, 9, 7, 7.500)), "#fffaea") + dots([[-4, -3], [3, -5], [2, 0], [-1, -7]], 1.200, "#dcc899");
const cheesyFloret = p(frilly(ring(0, 0, 10, 7, 9)), "#fffaea") + dots([[-6, 3], [5, 4], [0, 6]], 1.200, "#dcc899") + p("M-9.500-2C-10-11 10-12 9.500-2 9.500 2 6 2 5 0 4-2 2-1 2 2 1 6-3 6-3 1-3-2-5-1-6 1-8 3-9.500 1-9.500-2z", "#ffdf4a") + l("M-3-6.500C-1-7.500 1-7.500 3-6.500", "#fff6b8", 1.500);
const broccoli = p("M-5 2h10l-1.500 13c-2 2.500-5 2.500-7 0z", "#a9cf6a") + p(frilly(ring(0, -3, 11.500, 8, 9)), "#3f9438") + dots([[-6, -4], [-1, -8], [5, -6], [7, -1], [1, -2], [-4, 1]], 1.800, "#84cc62");
const almondFlake = p("M-7 0C-4-5 3-5 8 0 3 5-4 5-7 0z", "#fff3d2") + l("M-7 0C-4-5 3-5 8 0", "#c07a3a", 1.600);
/** A mushroom cut from top to stem. */
const mushCut = p("M-12 0C-12-8-6-12 0-12S12-8 12 0C12 4 6 4 4.500 2.500 5 6 6.500 8 6.500 10 3 14-3 14-6.500 10-6.500 8-5 6-4.500 2.500-6 4-12 4-12 0z", "#fbe8c4") + l("M-11 0C-11-7-5-10.600 0-10.600S11-7 11 0", "#8f4a1e", 4) + l("M-6 1.500c1-4 4-3 4 0M6 1.500c-1-4-4-3-4 0", "#a8743e", 1.700);
const tube = p("M-6-5L5-5c5 0 5 10 0 10h-11z", "#ffdc82") + e(-6, 0, 3, 5, "#ffeeb8") + ne(-6, 0, 1.500, 2.900, "#c98a2c") + l("M-1-2L5-2", "#fff6d6", 1.500);
const cuke = e(0, 0, 8, 7, "#3f8f3a") + ne(0, 0, 6.200, 5.300, "#e3f5bb") + dots([[-2.300, -1.500], [2.300, -1.500], [-2.300, 1.600], [2.300, 1.600]], 1, "#93c766");
const banger = p("M-22-1C-22-9-13-10-6-8 1-6 8-6 14-8 22-10 25 2 17 6 6 11-6 11-15 8-20 6-22 3-22-1z", "#a34c26") + l("M-14-4C-6-1 4 0 13-3", "#ffc9a0", 2.400, 0.700) + l("M-9 1l-2 6M0 2l-1 7M9 1l1 6", CHAR, 2.200);
/** Smooth heap of mash about 48 wide, its foot at y 14. */
const mashHeap = p("M-25 13C-28 5-21 0-17-1-17-9-9-12-5-12-3-19 6-20 8-13 15-13 19-7 18-2 24 0 28 7 25 13 17 19-17 19-25 13z", "#fff0b4") + l("M-15 0C-8 5 5 5 15-1M-20 9C-9 14 9 14 20 8M-4-11C-1-8 3-8 7-11", "#e3bd6a", 2);
const parsnip = (f = "#efc36e"): S => p("M-4-25C2-29 9-26 11-19 12-4 6 14 0 29-5 16-13-4-12-17-11-22-8-24-4-25z", f) + l("M-10-10L-5-10M9-6L3-6M-6 3L0 3M4 10L0 10", "#a8621f", 2.200) + q("M-8-15c0-4 2-6 5-7-2 3-2 7-2 11-1 2-3 0-3-4z", "#fff", 0.700);
const parsnipTop = l("M-1-24v-6M-1-24l-5-4M1-24l5-4", INK, 5.200) + l("M-1-24v-6M-1-24l-5-4M1-24l5-4", "#83a552", 2.800);
const carrot = p("M-6-15C-2-19 6-18 8-13 8-2 5 9 1 18-4 9-9-4-9-10-9-13-8-14-6-15z", CARROT) + l("M-8-6L-3-6M7-3L2-3M-4 4L0 4", "#b9500f", 1.900) + l("M-5-11C-4-13-2-14 0-14", "#ffd0a0", 2);
const beetWedge = p("M-11 5C-10-7 0-13 10-9 10 2 1 9-11 5z", "#a32254") + q("M-8 3C-5-3 1-7 8-7 6 0 0 5-8 3z", "#d94a7c") + l("M-5 1C-1-1 3-3 5-5", "#f7a3c0", 1.600);
const claw = p("M-5 16c0-4-1-7-3-10C-16-1-16-15-5-23c1 6 2 10 6 14 1-6 6-11 13-11C18-9 12 2 5 6c0 4 1 7 3 10z", "#ee4f30") + l("M-6 7c4 2 7 2 11 0", "#a52c20", 2.400) + l("M-10-6c0-4 1-7 3-10", "#ffc2ac", 2.600, 0.800);
/** Syrup running down from the shoulders of a parsnip. */
const syrupCoat = p("M-10-17C-9-26 8-27 10-17 10-12 9-7 8-3 7 0 4 0 4-4 3-8 1-8 1-3 1 2 1 6-1 8-4 9-5 5-5 0-5-4-7-3-8-7-9-10-11-13-10-17z", "#f08c0c", 'stroke-width="1.500"') + l("M-6-18C-5-22-2-23 2-23M-2 1L-2 4", "#fff0b0", 2.200);
/** Asparagus spear, cut end at 0,0. */
const spear = (f: S, tip: S): S => p("M-3.800 0L-3.800-34 3.800-34 3.800 0C2 1.500-2 1.500-3.800 0z", f) + p("M-4-32C-8-40-5-48 0-57 5-48 8-40 4-32c-2 2-6 2-8 0z", tip) + l("M-4-35L0-40 4-35M-3.500-42L0-47 3.500-42", "#2f5c28", 1.600) + p("M-3.800-18l3.800-7 3.800 7z", tip, 'stroke-width="1.500"') + l("M-1.500-3L-1.500-14", "#e3f6bd", 1.500);
const maki = (x: number, y: number, k = 1): S => put(p("M-12-2v11c0 8 24 8 24 0v-11z", "#1f3f35") + l("M-8 4v8M-2 6v8", "#5c8f78", 1.700) + e(0, -2, 12, 7.500, "#1f3f35") + ne(0, -2, 10.400, 6.200, "#fffdf6") + ne(0, -2, 5.600, 3.700, "#a3142c") + ne(0, -2.200, 4.700, 2.900, "#e8304a") + l("M-2.500-2.500q2-1.500 4 0", "#ffa3ae", 1.200), x, y, 0, k);
/** Squid ring. */
const squidRing = p("M-9 0C-9-9 9-9 9 0S-9 9-9 0zM-4 0C-4 4 4 4 4 0S-4-4-4 0z", "#fff0e6", 'fill-rule="evenodd"') + l("M-7-1C-6-5-2-6 1-6", "#f7a5b4", 1.700);
const tentacles = cords(["M-3-3C-6 3-10 4-11 9", "M-1-2C-2 5-5 7-4 12", "M2-2C3 5 2 8 5 12", "M4-3C7 2 10 3 12 7"], "#f58fa2", "#8f3d57", 3) + p("M-7-4C-7-11 7-11 7-4 7 0-7 0-7-4z", "#f9b3be");
const pepperStrip = (f: S): S => p("M-11 2C-9-7 9-8 11 1 9 4 7 3 6 2 3-2-4-2-6 3-7 5-11 5-11 2z", f) + l("M-7-1C-4-4 3-5 6-3", "#fff", 1.400, 0.600);
/** Crisp curled kale leaf. */
const kaleCrisp = (f: S, lit: S): S => p(frilly(([[0, 13], [7, 10], [6, 4], [13, 2], [12, -5], [15, -11], [8, -13], [5, -19], [-2, -17], [-8, -18], [-10, -11], [-15, -7], [-12, -1], [-14, 5], [-7, 7], [-5, 12]] as number[][]).reverse()), f) + l("M0 11C1 2 1-6-1-13M0 3l7-5M0 3l-7-4M1-5l7-3M1-5l-7-4", lit, 2);
const cake = p("M-17-4v8c0 10 34 10 34 0v-8z", "#c87a24") + e(0, -4, 17, 8.500, "#eba236") + l("M-9-6l3 1M-2-8l3 1M6-6l3-1M-4-2l3 1M4-1l3-1M-12 6l3 1M-3 9l3-.5M7 7l3-1", "#9a5310", 1.800) + l("M-12-6C-9-9-5-10-1-10", "#fff", 1.800, 0.600);
const CRUMBS = l("M-5-13l3 1M3-15l2 2M5-6l-3 1M-5-3l2 2M1 3l3-1M-6 7l3-1", "#94500f", 1.700) + l("M-7-15L-7-6", "#fff", 1.800, 0.500);
/** Fish finger seen from above. */
const crumbed = p("M-6-20L6-20c3 0 4 2 4 4L10 16c0 3-1 4-4 4h-12c-3 0-4-1-4-4v-32c0-3 1-4 4-4z", "#eba53a") + CRUMBS + l("M4 11l3 1M-3 14l3-1", "#94500f", 1.700);

export default {
  // -- salads and boards --------------------------------------------------------------
  // Ringed slices fanned over leaves, two white cheese rounds and walnuts in front.
  beetgoat:
    plateAt(45, "#5f93b8", "#fff", 31, 16) + put(leafUp("#4f9f42"), 14, 36, -48, 1) + put(leafUp("#4f9f42"), 50, 36, 48, 1) + put(leafUp("#6bb552"), 32, 32, 0, 1)
    + many(beetSlice, [[12, 38, 0, 1.100], [52, 38, 0, 1.100], [21, 25, 0, 1.150], [43, 25, 0, 1.150]])
    + put(goatRound, 32, 34, 0, 1.100) + put(goatRound, 25, 47, 0, 1.150) + many(walnut, [[42, 46, 16, 1], [50, 51, -20, 0.850]]),

  // Fat peach wedges round a drape of ham on dark leaves.
  peachham:
    plateAt(45, "#6f8fc9", "#fff", 31, 16) + put(leafUp("#2f7a3a"), 12, 34, -46, 1) + put(leafUp("#2f7a3a"), 52, 34, 46, 1) + put(leafUp("#3f9046"), 25, 28, -12, 0.950) + put(leafUp("#3f9046"), 40, 28, 14, 0.950)
    + put(peachHalf, 17, 32, -12, 0.980) + put(peachHalf, 48, 32, 12, 0.980) + put(hamRoll, 22, 48, -10, 0.850) + put(hamRoll, 43, 50, -10, 0.850),

  // Paddle board: ham rolls, a cut mozzarella, olives and bread.
  antipasti:
    p("M8 10h30l3-6c2-3 14-3 16 0l-1 7c4 1 6 4 6 8v32c0 5-3 8-8 8H10c-5 0-8-3-8-8V18c0-5 2-8 6-8z", "#c08044") + c(50, 7, 2.200, "#f7ead3") + l("M7 30h10M44 57h12M6 53h8", "#8f5a28", 1.700)
    + put(hamRoll, 24, 19, -6, 0.780) + put(hamRoll, 25, 32, -6, 0.780)
    + c(50, 24, 10.500, "#fffdf6") + q("M43 21c1-4 4-6 8-6-3 2-5 4-6 7-1 1-2 1-2-1z", "#fff", 0.900) + p("M41 28c6-5 14-5 19 0-1 8-18 8-19 0z", "#fff7e4") + l("M45 29q5-2 11 0", "#d9cba8", 1.500)
    + many(breadRound, [[42, 47, 14, 0.950], [53, 47, 14, 0.950]]) + many(greenOlive, [[11, 46, -20, 0.900], [23, 52, 20, 0.900]]) + put(blackOlive, 23, 43, 0, 0.900) + put(basil, 34, 41, 60, 0.550),

  // Round plate in four: hummus, falafel, olives, feta.
  mezze:
    e(32, 32, 30.500, 30, "#2f7f9a") + ne(32, 32, 26, 25.500, "#e8f5f6")
    + c(20, 20, 13.500, "#fff6e6") + ne(20, 20, 11, 11, "#ecc98a") + l("M12 21c0-7 8-10 13-6s2 11-4 11-6-6-2-6", "#c4924c", 2.200) + ne(20, 20.500, 3, 2.400, "#e0a10c") + dots([[14, 27], [27, 25], [26, 13]], 1.200, "#d2402a")
    + many(falafelBall, [[41, 16, 0, 0.780], [52, 26, 90, 0.780], [39, 31, 200, 0.780]])
    + many(greenOlive, [[12, 41, -10, 0.900], [27, 40, 30, 0.900]]) + put(blackOlive, 20, 51, 0, 0.950) + many(fetaCube, [[36, 47, 0, 0.850], [49, 42, 0, 0.850], [45, 54, 0, 0.850]]),

  // -- soups ----------------------------------------------------------------------------
  // Bright green, a split pod floating across it.
  peasoup:
    deep("#e6a93c", "#7cc23a", l("M13 30c4-5 10-7 17-7M50 34c-4 3-9 5-15 5", "#d5f0a0", 2.200)
      + put(p("M-22 0C-14-13 14-13 24-3 16 12-14 13-22 0z", "#3f8a30") + p("M-18 0C-11-8 12-8 19-2 12 7-11 8-18 0z", "#c4ea94") + many(pea, [[-9.500, 0, 0, 0.900], [0.500, 0, 0, 1.100], [10.500, -1, 0, 0.900]]) + l("M-22 0c-3 0-5-2-6-5", "#3f8a30", 3), 33, 22, -22, 1.050)
      + many(pea, [[15, 33, 0, 0.950], [26, 37, 0, 0.950], [47, 33, 0, 0.950]])),

  // Deep magenta with a spoonful of cream, beet cubes and dill.
  beetsoup:
    steam(32, 2) + put(deep("#f2efe6", "#b3124e", l("M12 32c3 4 9 6 16 6.500M52 29c-2-4-8-7-15-7.500", "#e8588a", 2.200)
      + many(cube("#8a1442", "#c62f66", "#6a0f34"), [[17, 29, 0, 0.850], [47, 33, 0, 0.850]]) + p("M22 31c-1-5 5-6 8-7 4-4 12-1 12 3 4 3 1 7-4 7-5 3-15 2-16-3z", "#fffdf6") + l("M28 30c3 2 8 1 9-1s-3-3-4-1", "#e0a9bc", 1.800)
      + put(dill, 37, 23, 50, 0.900), "", "#fff"), 0, 7.500, 0, 1, 0.900),

  // Pale gold soup in a blue handled cup, florets standing in it under grated cheese.
  cauliflowersoup:
    l("M8 34C-2 29-2 46 10 46M56 34c10-5 10 12-2 12", INK, 6) + l("M8 34C-2 29-2 46 10 46M56 34c10-5 10 12-2 12", "#3f6fa8", 3.400)
    + deep("#3f6fa8", "#ffd873", many(cauliFloret, [[18, 26, -12, 1.050], [46, 26, 12, 1.050], [32, 22, 0, 1.300]])
      + flecks([[24, 36, 20], [31, 38, -30], [39, 36, 40], [14, 34, -30], [50, 34, 20], [27, 33, 70], [44, 38, -10], [36, 33, 10]], "#f08c1c", 2.600, 2.600)),

  // Tomato broth crowded with pasta tubes and red beans.
  minestrone:
    deep("#5f9a4a", "#ee5a2c", many(kidneyBean("#8a1626"), [[17, 25, -20, 0.600], [48, 26, 24, 0.600], [24, 37, 10, 0.600]]) + many(tube, [[31, 22, -14, 1.150], [15, 34, 24, 1.050], [50, 34, -30, 1], [35, 38, 6, 1.050]])
      + put(basil, 40, 34, 60, 0.700) + dots([[24, 31], [37, 27], [12, 32], [53, 29]], 1.500, "#ffb08a")),

  // Chilled red soup in a footed glass, cucumber on the rim.
  gazpacho:
    p("M27 48h10v6h9c3 0 3 6 0 6H18c-3 0-3-6 0-6h9z", "#cfe7ea") + p("M4 22h56c0 17-9 29-20 29H24C13 51 4 39 4 22z", "#dff1f3") + q("M7.500 27h49C55 39 48 47.500 39 47.500H25C16 47.500 9 39 7.500 27z", "#e2351f") + q("M11 28c1 7 4 12 9 15-8-2-12-9-12-15z", "#fff", 0.600)
    + e(32, 22, 28, 10, "#eefafb") + ne(32, 22.500, 24.500, 7.800, "#f04a2a") + many(cuke, [[22, 20, -8, 0.950], [34, 23, 6, 0.950]]) + many(cube("#ff6a45", "#ffa07c", "#c92c18"), [[44, 24, 0, 0.620], [13, 24, 0, 0.560]])
    + put(basil, 30, 12, 50, 0.800) + put(basil, 23, 11, -40, 0.800) + put(cuke, 53, 16, 20, 1.200),

  // Red lacquer bowl, white tofu, dark seaweed, chopsticks across the back.
  misosoup:
    deep("#b3221f", "#c9873a", l("M13 27c4-4 10-6 16-6.500M52 34c-4 3-9 5-14 5.500", "#eec07a", 2.200) + many(p("M-9 3C-10-4-3-3 0-6 4-9 10-4 8 1 6 6 1 2-2 5-5 8-9 7-9 3z", "#1f5a44") + l("M-5 2C-2-1 2-1 5-3", "#6fae8c", 1.600), [[15, 32, 10, 1], [40, 25, -20, 1.050]])
      + many(cube("#fffdf4", "#fff", "#e2d3b0"), [[25, 26, 0, 1.050], [48, 32, 0, 1], [22, 36, 0, 0.950]]) + many(e(0, 0, 3, 2.500, "#7cc04a") + ne(0, 0, 1.200, 1, "#e9f6c4"), [[36, 34], [31, 38]]),
      cords(["M22 24L60 4", "M16 20L55 2"], "#3a2a28", INK, 2), "#2b1d1c") + l("M10 45c10 7 34 7 44 0", "#f2c14a", 2.200),

  // Iron pot, thick red stew, sausages across the top.
  sausagestew:
    l("M5 36H0M59 36h5", INK, 7) + l("M5 36H0M59 36h5", "#3a5f8a", 4) + p("M4 28h56v21c0 6-4 10-10 10H14c-6 0-10-4-10-10z", "#3a5f8a") + q("M9 40v9c0 4 2 6 5 7-5 0-8-3-8-7v-9z", "#fff", 0.400) + e(32, 28, 28, 13, "#5f86b0") + ne(32, 28.600, 24.500, 10.400, "#d63f1c")
    + put(banger, 28, 15, -14, 0.850) + put(banger, 38, 24, -14, 0.850) + many(kidneyBean("#8f1a28"), [[14, 27, 20, 0.620], [24, 35, -10, 0.640], [42, 35, 14, 0.640]]) + many(ne(0, 0, 3, 1.600, "#fbe6d0"), [[15, 23.500, 20], [25, 31, -10], [44, 31, 14]]),

  // Orange soup, cream ring, one whole red chilli.
  sweetpotsoup:
    steam(32, 2) + put(deep("#2f8f8a", "#ff9430", l("M13 31c1-6 9-8 19-8s18 3 18 8-9 8-18 8-13-3-12-6 8-4 13-3", "#fff3dc", 2.600) + many(chilliRing, [[17, 27, 0, 0.900], [45, 37, 0, 0.900]]) + put(chilli, 34, 27, -8, 1.250)), 0, 7.500, 0, 1, 0.900),

  // One big broccoli head standing in pale green, whole and flaked almonds.
  broccolisoup:
    deep("#d8697c", "#a5cc62", put(broccoli, 32, 18, 0, 1.450) + ne(32, 38, 12, 2.500, "#c9e592") + many(almondFlake, [[15, 28, 30, 0.950], [49, 28, -30, 0.950], [21, 35, -14, 0.950], [43, 36, 12, 0.950]]) + l("M10 33c1 2 3 3 5 4M54 33c-1 2-3 3-5 4", "#f3fbd8", 2)),

  // Brown earthenware, creamy brown soup, three cut mushrooms.
  porcinisoup:
    deep("#7d4a2c", "#d9b07c", l("M12 34c5 5 12 6 20 6s15-1 20-6", "#fbead0", 2.200) + many(mushCut, [[17, 25, -16, 0.950], [47, 25, 16, 0.950], [32, 25, 0, 1.250]]) + flecks([[24, 36, 20], [41, 36, -30], [12, 32, 60], [53, 32, -60]], "#5fae45"), "", "#c79a6a"),

  // -- vegetables -----------------------------------------------------------------------------
  // A peak of mash in a purple bowl, butter running down it.
  mash:
    steam(32, 0) + p("M4 40c0 12 10 20 20 20h16c10 0 20-8 20-20z", "#7a5fa0") + q("M10 46c1 6 5 9 11 10-8 0-13-5-13-10z", "#fff", 0.350) + e(32, 39, 28, 10, "#f3eefa")
    + p("M8 40C4 33 9 29 13 28 14 21 21 19 26 20 31 15 40 17 43 21 50 20 54 26 53 30 58 32 59 37 55 41 46 48 18 48 8 40z", "#fff3c4") + l("M14 34c5 6 11 1 17 5M35 40c6 1 10-5 16-3M17 27c3 3 6 2 8 1M43 27c2 2 5 2 7 1", "#dcb866", 2)
    + q("M20 28c1-5 23-6 25-1 2 4-2 5-2 9s-4 3-4 0-4-3-5 0 0 9-3 9-2-5-3-9-3-1-5 0-4-4-3-8z", "#ffdf2e") + l("M22 27c4-3 16-3 20-1", "#fff8b0", 1.800) + put(p("M-9-2L1-7 10-3 0 3z", "#fffbc0") + p("M-9-2L0 3 0 9-9 4z", "#ffec62") + p("M0 3L10-3 10 3 0 9z", "#f7d43a"), 32, 22, 0, 1.150)
    + flecks([[13, 39, 30], [47, 42, -30], [51, 34, 40]]),

  // White pan with a blue rim, heaped with orange beans.
  bakedbeans:
    p("M50 26l12-9c3-1 4 3 2 5L53 34z", "#3f6fa8") + p("M2 30h52v18c0 7-4 11-10 11H12C6 59 2 55 2 48z", "#f4f7f8") + q("M7 40v9c0 4 2 6 4 7-5-1-7-3-7-7v-9z", "#b9cbd4", 0.700) + e(28, 30, 26, 13.500, "#3f6fa8") + ne(28, 30.500, 22.500, 11, "#d2481a")
    + many(saucyBean, [[14, 27, -30, 1.050], [25, 22, 10, 1.050], [38, 23, 40, 1.050], [20, 33, 20, 1.050], [31, 29, -20, 1.100], [43, 31, 60, 1.050], [31, 37, 10, 1.050]]) + p("M22 41c0 4 0 10 3 10s2-5 3-10z", "#d2481a"),

  // Black roasting tin with parsnips, carrots and beetroot side by side.
  roastroots:
    l("M4 25C-2 25-2 41 4 41M60 25c6 0 6 16 0 16", INK, 5.200) + l("M4 25C-2 25-2 41 4 41M60 25c6 0 6 16 0 16", "#9fb0b8", 2.600) + r(3, 5, 58, 55, 9, "#8a9ba3") + r(7, 9, 50, 47, 6, "#3f4a52")
    + put(parsnip("#f3d48c"), 15, 31, -4, 0.850) + put(carrot, 32, 25, 3, 1.150) + put(parsnip("#f3d48c"), 48, 31, 4, 0.850)
    + many(beetWedge, [[24, 49, 6, 0.950], [41, 50, -6, 0.950]]) + put(dill, 32, 43, 70, 0.800),

  // Mound of mash with three sausages stuck in it and a moat of gravy.
  sausagemash:
    plateAt(47, "#c9574a", "#fff", 31, 14) + q("M8 47c2-7 46-8 50 0 1 7-13 9-25 9S6 54 8 47z", "#7a3a18")
    + put(banger, 43, 24, -58, 1.080) + put(mashHeap, 25, 32, 0, 0.920, 1.150) + p("M17 20c2-5 15-5 17-1 3 2 3 6 1 8-3 1-2 9-5 9s-1-7-4-7-1 5-4 4-1-6-4-7-3-4-1-6z", "#8a4620") + l("M20 20c2-2 7-3 10-2", "#e8ac74", 2)
    + put(banger, 45, 42, -34, 1.080) + many(pea, [[11, 49, 0, 0.850], [20, 53, 0, 0.850], [23, 46, 0, 0.850]]),

  // Deep orange chips in a blue pail, a little pot of dip.
  sweetfries:
    [[14, 8, 34, -16], [22, 2, 38, -7], [30, 4, 36, 1], [37, 1, 38, 8], [44, 9, 32, 17], [18, 14, 30, -4], [34, 11, 32, 4], [27, 13, 30, -3], [41, 16, 26, 10]].map(([x, y, h, a]) => put(p(`M-3.600 0L-3.600-${h} 3.600-${h} 3.600 0z`, "#f2701c") + l(`M-1-4L-1-${h - 4}`, "#ffb070", 1.700) + l(`M-3-${h - 1}L3-${h - 1}`, "#a83a0a", 2), x + 3, y + h, a)).join("")
    + p("M9 30h46l-5 26c0 4-2 5-5 5H19c-3 0-5-1-5-5z", "#4f8fb5") + l("M10 35h44", "#d8eef6", 2.400) + q("M14 38l3 18h3l-2-18z", "#fff", 0.500) + p("M35 45h22l-2 13c-1 3-17 3-18 0z", "#fffaf0") + e(46, 45, 11, 4.500, "#fffaf0") + ne(46, 45.200, 8.600, 3, "#f7a0a0") + flecks([[44, 45, 20], [49, 45.500, -20]], "#4f9a3c", 1.800, 1),

  // Heap of dark crinkled leaves, red chilli over them.
  kalecrisps:
    many(kaleCrisp("#1f5a40", "#7fb78c"), [[14, 30, -40, 1], [50, 30, 40, 1], [24, 18, -16, 1], [41, 18, 18, 1]]) + many(kaleCrisp("#2f7a4c", "#b9dc9a"), [[32, 14, 4, 0.900], [20, 34, 60, 0.900], [45, 35, -60, 0.900], [33, 30, 8, 1.050]]) + many(p("M-2-1.500L2-1 1.500 1.500-2 1z", "#e0301f", 'stroke-width="1.200"'), [[22, 20], [40, 14], [30, 22], [47, 27], [15, 29], [39, 30]])
    + p("M3 42h58c-1 10-10 17-20 17H23C13 59 4 52 3 42z", "#f0a23a") + l("M8 47c10 5 38 5 48 0", "#fff3d2", 2.400) + put(chilli, 33, 36, -6, 1.150),

  // Bamboo steamer packed with broccoli, carrot and beans.
  steamedveg:
    steam(32, -1) + e(32, 35, 30, 13, "#e8bd6c") + ne(32, 35, 26, 10.500, "#8a5a28")
    + many(p("M-3-14C-1-16 2-16 3-14L3 13C1 16-1 16-3 13z", "#4f9a3c") + l("M-.5-11L-.5 8", "#b5e08a", 1.500), [[42, 26, -14, 0.900], [48, 27, 2, 0.900], [54, 30, 16, 0.850]])
    + put(broccoli, 14, 27, -8, 1.050) + put(broccoli, 29, 22, 4, 1.150) + many(e(0, 0, 7.500, 6, CARROT) + ne(0, 0, 4.200, 3.200, "#ffb866"), [[23, 38, -10, 1], [36, 38, 8, 1], [48, 38, 0, 1]])
    + p("M2 35c0 14 60 14 60 0v14c0 15-60 15-60 0z", "#e8bd6c") + l("M2 47c3 12 57 12 60 0", "#a86d2c", 2) + l("M12 44v13M24 47v13M40 47v13M52 44v13", "#c08a3c", 1.700),

  // Thick toast on a plate, beans tumbling over the edge.
  beansontoast:
    e(32, 34, 31, 28, "#6f9bc4") + ne(32, 33, 25.500, 22.500, "#fff")
    + p("M12 53c1-9 0-15-1-21C2 27 5 9 18 8h28c13 1 16 19 7 24-1 6-2 12-1 21 0 4-40 4-40 0z", "#b9702c") + q("M15 50c.8-8 0-13-1-19.500C6 27 9 12 19 11.500h26c10 .5 13 15 5 19-1 6.500-1.800 11.500-1 19.500 0 2-34 2-34 0z", "#f7d08a")
    + p("M15 26c-3-6 3-11 8-10 5-4 13-3 17-1 6-1 11 5 8 10 3 5 1 10-2 12-1 4-1 12-5 12s-3-6-5-6-3 3-7 3-8-1-9-6c-5-2-7-8-5-14z", "#d2481a")
    + many(saucyBean, [[23, 23, -20, 1.150], [35, 20, 10, 1.150], [43, 27, 60, 1.150], [31, 30, 20, 1.200], [21, 34, 50, 1.100], [40, 36, -30, 1.150], [30, 40, 0, 1.100]]),

  // Rounds of courgette, aubergine and tomato standing in a ring.
  ratatouille:
    e(32, 34, 30.500, 27, "#8a4a34") + e(32, 32, 30.500, 27, "#b5603f") + ne(32, 32, 26.500, 23, "#c9301c")
    + Array.from({ length: 12 }, (_, i) => put([e(0, 0, 8, 9.500, "#3f8f3a") + ne(0, 0, 6, 7.400, "#e9f3b0") + dots([[-1.500, -2.500], [2, 0], [-1.500, 2.500]], 0.900, "#a9c75a"), e(0, 0, 8, 9.500, "#5a2a80") + ne(0, 0, 6, 7.400, "#f3e3b8") + dots([[-1.500, -2], [2, 1], [-1, 3]], 0.900, "#b58a4c"), e(0, 0, 8, 9.500, "#c9281c") + ne(0, 0, 6, 7.400, "#ff7a55") + dots([[-1.500, -2.500], [2, 0], [-1.500, 2.500]], 1, "#ffe2a8")][i % 3], 32 + 18.500 * Math.cos(i * Math.PI / 6), 32 + 15.500 * Math.sin(i * Math.PI / 6), i * 30 + 20)).join("")
    + ne(32, 32, 7, 6, "#c9301c") + many(basil, [[28, 31, -50, 0.850], [37, 31, 50, 0.850]]),

  // Two green boats, brown mince, cheese melted over.
  stuffedcourgette:
    plateAt(46, "#e6b04a", "#fff", 31, 15)
    + [[31, 20, -12], [33, 42, -12]].map(([x, y, a]) => put(p("M24-5L32-8 34 0 25 5z", "#b5cf7c") + p("M-28-2C-29 9-20 15-6 15 10 16 26 13 27-1 27-10-28-10-28-2z", "#2f6f30") + l("M-22 7C-12 13 10 13 21 7", "#a3cf72", 2.200) + e(-0.500, -3, 27.500, 8.500, "#dff0a4") + p("M-22-3C-22-8-15-7-12-10-7-13-2-10 3-11 9-13 13-9 17-8 22-7 22-2 17 0 6 3-9 3-17 1-20 0-22-1-22-3z", "#7a3d22") + dots([[-19, -3], [18, -4], [-17, -6]], 1.500, "#b5704a") + p("M-16-6C-13-13-4-14 3-13 10-13 16-9 15-4 14 0 11-2 10 2S5 8 4 3-1-1-3 4-9 5-8 0-16-1-16-6z", "#ffc93c") + dots([[-6, -8], [3, -7], [10, -7]], 1.500, "#d9862a"), x, y, a)).join(""),

  // Long char-striped slices and red pepper on dark slate.
  grilledveg:
    r(1.500, 12, 61, 47, 6, "#55636b") + q("M5 18c0-2 1-3 3-3h22v2H8c-1 0-2 1-2 3v10H5z", "#fff", 0.400)
    + put(p("M-9-24C-6-29 6-29 9-24 12-8 12 10 9 24 6 29-6 29-9 24-12 10-12-8-9-24z", "#3f8a38") + q("M-7-23C-4-26.500 4-26.500 7-23 9.500-8 9.500 10 7 23 4 26.500-4 26.500-7 23-9.500 10-9.500-8-7-23z", "#dceda0") + l("M-7-15L7-19M-8-5L8-9M-8 5L8 1M-8 15L8 11", CHAR, 3), 14, 32, -4, 0.980)
    + put(p("M-6-26C-2-29 3-29 6-26 9-14 14-2 13 13 11 26-11 26-13 13-14-2-9-14-6-26z", "#5a2a80") + q("M-4-24.500C-1-26.500 2-26.500 4-24.500 7-13 11.500-1 10.500 12.500 8.500 22-8.500 22-10.500 12.500-11.500-1-7-13-4-24.500z", "#f3e0b4") + l("M-6-13L6-17M-9-3L9-7M-10 7L10 3M-9 16L9 13", CHAR, 3), 33.500, 34, 2, 0.980)
    + put(p("M-8-15C-3-20 6-18 9-12 11-4 9 6 7 14 2 19-6 17-9 12-11 3-10-7-8-15z", "#e3301f") + l("M-7-7L7-10M-8 2L8-1M-7 11L6 8", CHAR, 3) + l("M-5-13C-2-15 2-15 5-13", "#ffb09a", 2), 53, 21, 6, 0.850)
    + put(p("M-8-13C-3-18 6-16 9-10 10-4 9 6 7 12 2 16-6 14-9 10-11 3-10-6-8-13z", "#f6bb1e") + l("M-7-6L7-9M-8 2L8-1M-7 10L6 7", CHAR, 3), 53, 45, -6, 0.850),

  // Four golden roots in a fan, shiny syrup zigzagged over.
  roastparsnips:
    plateAt(45, "#4a8f88", "#fff", 31, 17) + p("M10 51c4-7 40-8 44-1 3 6-10 9-22 9s-25-2-22-8z", "#f08c0c") + l("M20 54c6 2 16 2 24 0", "#ffe08a", 2)
    + put(parsnipTop + parsnip("#fbe6b0") + syrupCoat, 12, 33, 24, 0.980) + put(parsnipTop + parsnip("#fbe6b0") + syrupCoat, 52, 33, -24, 0.980) + put(parsnipTop + parsnip("#fbe6b0") + syrupCoat, 32, 33, 0, 1.080),

  // Square slab: aubergine rounds, mince, thick browned top.
  moussaka:
    plateAt(49, "#5f86b0", "#fff", 31, 12) + p("M5 24L18 12h42L48 24v29H5z", "#8a4526") + p("M48 24L60 12v28L48 53z", "#6b321a")
    + flecks([[12, 40, 20], [20, 42, -30], [28, 40, 10], [36, 42, 40], [44, 40, -20], [52, 38, -40], [56, 33, -40]], "#c9774a", 2.400)
    + [[11, 34], [26.500, 34], [41, 34], [11, 49], [26.500, 49], [41, 49]].map(([x, y]) => e(x, y, 7.500, 3.800, "#5a2a80") + ne(x, y, 5.600, 2.200, "#f7e6bf")).join("")
    + p("M3 23L17 9h44v9L49 30c-4 3-5-1-8 0s-4 3-7 1-5-2-8 0-5 2-8 0-5-2-8 0-8 0-7-7z", "#ffd25e") + p("M3 23L17 9h44L49 23z", "#ffe594") + ne(18, 18.500, 5, 2.200, "#c9761f") + ne(47, 12.800, 5, 1.800, "#c9761f") + ne(43, 20, 4, 1.600, "#c9761f") + e(31, 14.500, 9.500, 5, "#5a2a80") + ne(31, 14.200, 7.200, 3.400, "#f7e6bf") + put(basil, 37, 9, 60, 0.600),

  // Spears side by side, butter melting on them, lemon at the edge.
  lemonasparagus:
    plateAt(39, "#d9718a", "#fff", 31, 21) + [[8, 17, 0], [5, 30, 1], [8, 43, 0]].map(([x, y, i]) => put(spear(i ? "#93c95a" : "#7fb54a", i ? "#6aa04a" : "#5c8f3c"), x, y, 86, 1.120, 0.960)).join("")
    + q("M17 21c2-5 21-6 23-1 2 4-1 5-1 10s-4 5-5 1-3-2-4 4-1 9-4 8-1-9-3-11-6-5-6-11z", "#ffdf2e") + l("M20 21c4-3 12-3 17-2", "#fff8b0", 1.800) + put(p("M-9-2L1-7 10-3 0 3z", "#fffbc0") + p("M-9-2L0 3 0 9-9 4z", "#ffec62") + p("M0 3L10-3 10 3 0 9z", "#f7d43a"), 29, 17, 0, 1.050) + lemonSlice(25, 49, 1.200),

  // Red dish, white florets pushing up through a browned cheese blanket.
  cauliflowercheese:
    l("M4 38H0M60 38h4", INK, 7) + l("M4 38H0M60 38h4", "#c9402f", 4) + many(cheesyFloret, [[17, 24, -10, 1.050], [47, 24, 10, 1.050], [32, 18, 0, 1.200]])
    + p("M3 36h58l-4 17c-1 4-3 6-7 6H14c-4 0-6-2-7-6z", "#c9402f") + q("M9 45c1 5 2 8 5 10-4-1-5-3-6-7l-1-3z", "#fff", 0.400)
    + p("M2 35C2 29 12 27 32 27s30 2 30 8c-1 4-5 2-7 5s-4 7-7 4-2-4-6-3-4 9-8 8-3-7-7-7-3 4-7 4-3-5-7-5-10-1-11-6z", "#ffd83e") + many(cheesyFloret, [[19, 34, -6, 0.950], [44, 34, 6, 0.950]]) + ne(32, 35, 4, 1.900, "#c9761f") + ne(8, 34.500, 2.500, 1.500, "#c9761f") + ne(56, 34.500, 2.500, 1.500, "#c9761f"),

  // Whole roast head, rust and gold, yogurt poured over the crown.
  roastcauli:
    plateAt(49, "#6a5a9a", "#fff", 31, 12) + put(leafUp("#6f9a3c", "#cfe09a"), 12, 48, -58, 0.800) + put(leafUp("#6f9a3c", "#cfe09a"), 52, 48, 58, 0.800)
    + [[14, 36, 10], [50, 36, 10], [24, 43, 10], [41, 43, 10], [15, 23, 9.500], [49, 23, 9.500], [25, 14, 10], [39, 14, 10], [32, 29, 12]].map(([x, y, k], i) => p(frilly(ring(x, y, k * 0.950, 7)), i % 2 ? "#e08a24" : "#eda23a") + dots([[x - 3, y - 2], [x + 3.500, y - 2], [x, y + 3.500]], 1.700, "#8a3c10")).join("")
    + p("M16 17c4-9 27-11 32-1 2 4-2 5-2 11s-5 6-5 1-4-5-5 1 0 13-4 13-3-8-4-13-4-2-5 1-5 2-5-3-4-5-2-10z", "#fffdf6") + flecks([[24, 15, 20], [31, 12, -40], [39, 15, 50], [33, 21, 10], [27, 21, -30]], "#4f9a3c", 2.400, 2) + dots([[36, 27], [22, 19], [43, 20]], 1.500, "#c9321c"),

  // -- from the sea ---------------------------------------------------------------------------
  // Thick steak, char lines on top, ruby inside, soy in a small dish.
  tunasteak:
    plateAt(45, "#8fb8a4", "#fff", 31, 16)
    + p("M5 20L7 33c2 4 26 7 36 1l5-17z", "#e02c4c") + l("M10 27c5 2 11 3 17 2.500M31 32c5 0 9-1 12-3", "#ff9aa8", 2.200) + l("M8 34c5 4 26 5 35 0", "#8a5a46", 3)
    + p("M5 20C4 11 13 4 29 4c13 0 20 5 20 11 0 8-9 11-22 11C14 26 6 25 5 20z", "#a97a62") + l("M14 9l11 16M23 5l14 20M33 4.500l11 15", CHAR, 3.200)
    + [[37, 33, 8], [49, 36, 14]].map(([x, y, a]) => put(p("M-10 11C-13 1-9-12 0-13 9-14 12-6 11 2S6 13 0 13-8 14-10 11z", "#a97a62") + q("M-7.500 9.500C-10 1-7-9.500 0-10.500 7-11.500 9-5 8.500 2S4 10.500 0 10.500-6.500 11-7.500 9.500z", "#e8304f") + l("M-3-6v11M2-7v12", "#ffa9b6", 2) + l("M-6-10L-3-7M3-12L4-9", CHAR, 2.400), x, y, a, 1)).join("")
    + e(18, 48, 14, 8, "#3a4f7a") + e(18, 46, 14, 7, "#f2f5f8") + ne(18, 46.500, 11, 4.800, "#3a1a10") + l("M11 45.500q4-2 7-1", "#c98a5a", 1.600),

  // Crumbed fingers stacked crosswise, one broken to show white fish.
  fishfingers:
    plateAt(39, "#4f8fb5", "#fff", 31, 21) + many(crumbed, [[15, 33, 14, 1.050], [30, 32, 14, 1.050]])
    + put(p("M-6-20L6-20c3 0 4 2 4 4L10 20C6 22 4 17 1 20-2 23-6 18-10 21L-10-16c0-3 1-4 4-4z", "#eba53a") + p("M10 9L10 20C6 22 4 17 1 20-2 23-6 18-10 21L-10 11C-6 8-4 13-1 10 3 7 6 12 10 9z", "#fffdf4") + l("M-4 15l3 1M4 14l3 1", "#cfd6d2", 1.500) + CRUMBS, 46, 28, 14, 1.050)
    + e(17, 53, 12, 6.500, "#f2f5f8") + ne(17, 52.500, 9, 4.200, "#d9301c") + l("M12 52q4-2 7 0", "#ff9a80", 1.600) + lemonSlice(47, 52, 0.950),

  // Black wok, white rings, pink tentacles, chilli and pepper.
  squidwok:
    p("M53 32L62 21c2-2 4 0 2 3L56 40z", "#a86d3a") + p("M1 32h57C56 48 45 60 30 60S3 48 1 32z", "#3f4a4f") + q("M8 43c3 7 8 10 15 12-10-1-16-6-18-12z", "#fff", 0.300) + e(29.500, 32, 28.500, 13.500, "#7d8c93") + ne(29.500, 32.600, 25, 11.200, "#c2451a")
    + put(pepperStrip("#f6c62e"), 14, 39, -30, 0.950) + put(tentacles, 15, 25, 150, 1.250) + put(chilli, 42, 18, 16, 1.150) + many(squidRing, [[31, 26, 0, 1.250], [47, 31, 0, 1.200], [33, 40, 0, 1.250]]) + many(chilliRing, [[21, 35], [45, 41]]),

  // Two fat golden cakes, a red claw rising behind.
  crabcakes:
    plateAt(48, "#e8c04c", "#fff", 31, 13) + put(claw, 47, 20, 22, 1.050)
    + put(cake, 25, 26, 0, 1.050) + put(cake, 20, 44, 0, 1)
    + p("M28 47c0-9 6-14 14-14s17 5 17 14c-4 8-27 8-31 0z", "#d98a2e") + p("M30.500 46c1-7 5-10.500 11.500-10.500S56 39 56.500 46c-5 5-21 5-26 0z", "#fff6ea") + l("M36 41q3-3 6-1M45 45q3-3 6-1M36 47q3-2 5 0", "#ee5a34", 2.400) + flecks([[47, 39, 20], [42, 45, -30]], "#4f9a3c"),

  // Five dark rolls with ruby tuna hearts on a wooden block.
  tunarolls:
    r(2, 46, 60, 10, 2.500, "#c98d4e") + l("M12 56v5M52 56v5", INK, 5.400) + l("M12 56v4M52 56v4", "#a86d2c", 2.600)
    + maki(20, 14, 0.950) + maki(44, 14, 0.950) + maki(12, 35, 0.900) + maki(52, 35, 0.900) + maki(32, 36, 1.050),
} as Record<string, S>;
