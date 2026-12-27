import { INK, at, banana, c, cherries, dots, e, l, ne, nr, p, q, r, scoop, strawberry, swirl, tomato, type S } from "./kit.ts";

// The juice bar. How to read a drink at a glance:
//   juice      tall straight tumbler, clear colour, ice and a straw
//   smoothie   curvy footed glass with a thick swirl on top (breakfast ones, with oats or spice, in a jar)
//   milkshake  fluted diner glass, whipped cream and a striped straw
//   cooler     round goblet; iced tea: wide tumbler with a tea tag; lemonade on ice: jug-handled jar
// The main fruit is big at the front right, the second one smaller on the rim.

// -- every part is drawn round 0,0, about 30 across, and placed with put -------------
const put = (s: S, x: number, y: number, k = 1, a = 0): S => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})">${s}</g>`;
/** A 64 × 64 kit drawing, moved so that its middle is 0,0. */
const mid = (s: S, k: number, a = 0): S => put(put(s, -32, -32), 0, 0, k, a);
const shine = (x: number, y: number, k = 1): S => put(q("M-3 5c-1-6 2-10 7-12-2 4-4 7-4 11 0 3-3 4-3 1z", "#fff", 0.6), x, y, k);
const lf = (x: number, y: number, a: number, k = 1, f = "#62ad48"): S => put(p("M0 0C-6-4-6-11 0-16 6-11 6-4 0 0z", f) + l("M0-3v-7", "#356f30", 1.5), x, y, k, a);
const lit = (f: S, t = 0.4): S => "#" + [1, 3, 5].map(i => Math.round(parseInt(f.slice(i, i + 2), 16) * (1 - t) + 255 * t).toString(16).padStart(2, "0")).join("");

// fruit
const strawb = mid(strawberry, 0.68);
const cherry = mid(cherries, 0.6);
const nana = mid(banana, 0.72);
const nanaSlice = c(0, 0, 7.5, "#f6d55c") + ne(0, 0, 5.8, 5.8, "#fff3bf") + dots([[-2, 0.6], [2, 0.6], [0, -2.2]], 1.1, "#a67c38");
const APPLE = "M0-8C-4-12-14-11-15-1-15 8-9 15-4 15-2 15-1 14 0 14 1 14 2 15 4 15 9 15 15 8 15-1 14-11 4-12 0-8z";
const apple = l("M0-7C0-11 1-14 3-16", INK, 3.4) + lf(2, -11, 62, 0.8) + p(APPLE, "#df3b34") + shine(-8, 0, 1.1);
const appleCut = l("M0-7C0-11 1-14 3-16", INK, 3.4) + p(APPLE, "#df3b34") + put(q(APPLE, "#fff3cf"), 0, 0.4, 0.8) + q("M0-4C-6-1-6 7 0 9 6 7 6-1 0-4z", "#f3dca0") + put(q("M0-3C-2.200 0-2 3 0 3S2.200 0 0-3z", "#5b321e"), -2.4, 3, 1, 10) + put(q("M0-3C-2.200 0-2 3 0 3S2.200 0 0-3z", "#5b321e"), 2.4, 3, 1, -10);
const pear = l("M0-14C0-17 1-19 3-20", INK, 3.4) + lf(1, -15, 66, 0.8) + p("M0-16C-6-16-6-10-7-5-9 0-14 2-14 8-14 14-7 16 0 16S14 14 14 8C14 2 9 0 7-5 6-10 6-16 0-16z", "#c5d042") + dots([[4, 10], [8, 6], [3, 4], [-2, 12]], 0.9, "#8b9527") + shine(-7, 6, 1.1);
const peach = lf(1, -11, 60, 0.95) + lf(0, -11, -58, 0.8, "#79bd58") + p("M0-11C-9-15-16-8-15 1-14 10-6 15 0 15S14 10 15 1C16-8 9-15 0-11z", "#ffac62") + q("M2-10C9-13 14-8 13.500 1 13 8 8 12.500 3 13.500 8 6 7-3 2-10z", "#f0655a", 0.75) + l("M0-11C6-5 7 3 3 10", "#c94f3c", 1.9) + shine(-8, 0, 1.1);
const grapes = l("M0-10V-16L5-18", INK, 3.2) + lf(1, -12, 62, 0.95) + [[-9, -7], [0, -8], [9, -7], [-5, 0], [5, 0], [0, 8]].map(([x, y]) => c(x, y, 5.9, "#8d4bb5") + ne(x - 2, y - 2, 1.7, 1.7, "#fff", 0.7)).join("");
const blueberry = c(0, 0, 8, "#5470c4") + put(q("M0-4.500l1.300 2.600 2.900-.5-1.300 2.500 1.700 2.200-2.900.3-1.700 2.200-1.700-2.200-2.900-.3 1.700-2.200-1.300-2.500 2.900.5z", "#2b3a7c"), 1, -1, 0.95) + q("M-5.500 1c0-3 1-5 3-6-1 2-1.500 4-1 6-.5 1.500-1.700 1.500-2 0z", "#fff", 0.55);
const blueberries = lf(-3, -5, -40, 0.85) + put(blueberry, 0, -6.5) + put(blueberry, -8, 6) + put(blueberry, 8, 6);
/** A berry built from beads. */
const beads = (f: S, dk: S, long = 0): S => p(`M0 ${15 + long}C-8 ${13 + long}-13 4-12-3-11-10-5-12 0-12S11-10 12-3C13 4 8 ${13 + long} 0 ${15 + long}z`, dk)
  + [[-7, -5], [0, -6], [7, -5], [-8, 1.5], [-2.700, 1], [2.900, 1], [8, 1.5], [-5.500, 7], [0, 7.5], [5.500, 7], [0, 12]].map(([x, y]) => ne(x, y + (y > 5 ? long : y > 0 ? long / 2 : 0), 3.2, 3.2, f) + ne(x - 0.9, y - 1 + (y > 5 ? long : y > 0 ? long / 2 : 0), 1, 1, "#fff", 0.75)).join("");
const cap = p("M0-8C-3-6-7-6-9-8-6-9-4-11-4-14-2-14-1-13 0-12 1-13 2-14 4-14 4-11 6-9 9-8 7-6 3-6 0-8z", "#62ad48") + l("M0-12v-5", "#3f7a33", 2.6);
const rasp = beads("#f0527c", "#c42252") + cap;
const black = beads("#6b4a94", "#33204f", 1.5) + cap;
const melon = p("M-17-8C-15 9-6 15 0 15S15 9 17-8z", "#3f9c45") + q("M-14.800-7C-13 7-5 12.500 0 12.500S13 7 14.800-7z", "#e9f7c8") + q("M-12.500-7C-11 5-4.500 10 0 10S11 5 12.500-7z", "#f24d58") + [[-7, -2, 12], [0, -2, 0], [7, -2, -12], [-3.500, 4, 8], [3.500, 4, -8]].map(([x, y, a]) => put(q("M0-2.600C-1.900 0-1.600 2.400 0 2.400S1.900 0 0-2.600z", "#33201b"), x, y, 1, a)).join("");
const pomeg = p("M-5-11l-2-7 4 2 3-3 3 3 4-2-2 7z", "#d8373f") + c(0, 1, 14.5, "#d8373f") + p("M-9 1C-9-7-3-9 2-8S11-1 10 5 3 12-2 11-9 6-9 1z", "#ffedc4") + dots([[-4.500, -2], [1, -4], [6, -1], [-5, 4], [0, 1.500], [5.500, 4.500], [0, 7.500]], 2.5, "#c3163c") + dots([[-5.200, -2.800], [0.300, -4.800], [5.300, -1.800], [-5.700, 3.200], [-0.700, 0.700], [4.800, 3.700]], 0.8, "#ffb3bd") + shine(-10, -1, 0.7);
const kiwi = c(0, 0, 15, "#8a6236") + ne(0, 0, 12.8, 12.8, "#8cc63a") + ne(0, 0, 9, 9, "#a9db55") + ne(0, 0, 4.2, 3.6, "#fbf8d8") + dots([0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map(a => [Math.cos(a * Math.PI / 180) * 7.2, Math.sin(a * Math.PI / 180) * 7]), 1.3, "#2f2418");
const papaya = p("M0-19C-6-18-7-9-10-2-13 6-10 17 0 17S13 6 10-2C7-9 6-18 0-19z", "#e9a52f") + q("M0-15.500C-4-14-5-7-7.500-1-10 6-8 14 0 14S10 6 7.500-1C5-7 4-14 0-15.500z", "#ff7f45") + q("M0-7C-3-4-5 2-5 6S-3 11.500 0 11.500 5 10 5 6 3-4 0-7z", "#ffc27a") + dots([[0, -2.500], [-2, 2], [2, 2], [-2.300, 6.500], [2.300, 6.500], [0, 9.300]], 1.8, "#2f2320");
const passion = c(0, 0, 14.5, "#6f3a78") + ne(0, 0, 11.6, 11.4, "#fff0e4") + p("M-8 0C-9-6-4-9 0-8 5-10 10-5 8 0 10 5 5 9 0 8-5 10-9 5-8 0z", "#ffb51f", 'stroke-opacity="0"') + [[-4, -3, 40], [1, -4.500, 10], [5, -1, -50], [-4.500, 2.500, 120], [0, 0.500, 0], [3.500, 4, -30], [-1, 5, 20]].map(([x, y, a]) => put(ne(0, 0, 1.3, 1.9, "#2f1f1a"), x, y, 1, a)).join("");
const PINE = "#f4b52e";
const pine = lf(0, -5, 0, 0.9, "#4f9440") + lf(-3, -5, -38, 0.85) + lf(3, -5, 38, 0.85) + p("M0-7C8-7 11-1 11 5S8 17 0 17-11 11-11 5-8-7 0-7z", PINE) + l("M-8-3L8 13M-10.500 4L2 16.500M0-6.500L10.500 4M8-3L-8 13M10.500 4L-2 16.500M0-6.500L-10.500 4", "#b0700f", 1.6);
const pineWedge = p("M-13-7C-6-13 6-13 13-7L1 12h-2z", "#ffd84d") + l("M-13-7C-6-13 6-13 13-7", INK, 5.6) + l("M-13-7C-6-13 6-13 13-7", "#b5832b", 3.4) + l("M-5-5L-1 6M5-5L1 6", "#e0a01e", 1.7);
/** Citrus slice. */
const citrus = (skin: S, flesh: S, pith = "#fff6da"): S => c(0, 0, 14.5, skin) + ne(0, 0, 11.8, 11.8, pith) + [0, 60, 120, 180, 240, 300].map(a => put(q("M0-1.400C-5.500-5.500-5.500-9.500 0-10.800 5.500-9.500 5.500-5.500 0-1.400z", flesh), 0, 0, 1, a)).join("");
const orange = citrus("#f5861c", "#ffa02e");
const lemon = citrus("#f6cf2b", "#ffe04a", "#fffbe0");
const lime = citrus("#5fa52c", "#a6d653", "#f2f9d2");
const mango = l("M7-12l2-5", INK, 3.4) + lf(8, -13, -70, 0.8) + mid(p("M10 42C6 26 20 8 38 10c14 1 21 13 17 26-4 14-16 22-28 20-9-1-15-6-17-14z", "#fbb52f", `stroke-width="${2.2 / 0.62}"`).replace(/stroke-width="2.2" /, "") + q("M12.500 40C10 26 22 12 37 12.500c10 1 15 7 15.500 13-8-7-18-5.500-25.500 0-7 5-9 14-8 23-4-2-5.500-5-6.500-8.500z", "#e8502f", 0.85) + q("M20 34c2-8 8-14 15-16-6 5-9 10-11 17z", "#fff", 0.6), 0.62);
const coco = e(0, 0, 16, 14, "#8a5a38") + ne(0, -1, 13.4, 11.2, "#fffdf4") + ne(0, 0.600, 8.4, 6.4, "#d9e5e2") + l("M-13 9l-2 2.500M13 9l2 2.500M-7 13.500l-1 2.500M7 13.500l1 2.500", "#6f4527", 1.8);
const avo = p("M0-18C-6-18-8-10-10-4-13 3-12 16 0 16S13 3 10-4C8-10 6-18 0-18z", "#3f6f2c") + q("M0-15.500C-4.500-15.500-6-8.500-8-3.500-10.500 3-9.500 13.500 0 13.500S10.500 3 8-3.500C6-8.500 4.500-15.500 0-15.500z", "#b5d354") + q("M0-12C-3-12-4-7-5.500-3-8 3-7 11 0 11S8 3 5.500-3C4-7 3-12 0-12z", "#eef0a0") + c(0, 4, 5.6, "#93572c") + ne(-1.8, 2.200, 1.6, 1.6, "#fff", 0.55);

// vegetables, roots and leaves
const carrot = lf(-2, -11, -34, 0.85, "#4f9f41") + lf(2, -11, 34, 0.85, "#4f9f41") + lf(0, -11, 0, 0.95) + p("M-8-10C-5-14 5-14 8-10 10-2 4 13 0 18-4 13-10-2-8-10z", "#f5842a") + l("M-7.500-5h6M1 0h6M-4.500 6h5", "#b85210", 2) + shine(-3, -6, 0.6);
const beet = lf(-3, -9, -38, 1, "#4f9f41") + lf(3, -9, 38, 1, "#4f9f41") + lf(0, -9, 0, 1.1) + l("M-3-9l-2-5M3-9l2-5M0-9v-7", "#d43a78", 2.2) + p("M0-10C9-10 14-5 14 1 14 9 6 12 2 14L0 20-2 14C-6 12-14 9-14 1-14-5-9-10 0-10z", "#a01f55") + l("M7 7c-2 2-4 3-6 3.500M-11 3c1 2 2 3 4 4", "#6f0f38", 1.6) + shine(-7, -1, 1);
const STALK = "#a8d468";
const celery = lf(-5, -15, -48, 0.95, "#5fae41") + lf(6, -15, 48, 0.95, "#5fae41") + lf(-2, -17, -14, 1.05) + lf(3, -17, 16, 1.05) + p("M-9-17C-8-6-8 6-9 18h7l1-35zM9-17C8-6 8 6 9 18H2L1-17z", STALK) + p("M-4.500-15C-5-4-5 6-5 18H5C5 6 5-4 4.500-15z", "#bfe382") + l("M-1.500-11V15M2-11V15", "#7fb044", 1.4);
const kale = l("M0 24V10", INK, 5.4) + l("M0 24V10", "#d9ecb0", 3.2) + p("M0 17C-3 19-6 17-6 14-10 15-12 11-10 8-14 7-14 2-11 1-15-1-14-6-11-7-14-10-11-14-8-13-9-18-4-20-2-17 0-21 5-21 5-17 9-19 12-14 9-12 14-11 15-6 11-5 15-2 14 3 11 3 14 7 11 11 8 10 9 15 4 19 0 17z", "#2f7a3e") + l("M0 17V-13M0 10l-6-4M0 10l6-4M0 3l-7-4M0 3l7-4M0-4l-6-4M0-4l6-4", "#cfeaa6", 1.9);
const cuke = c(0, 0, 14.5, "#3f8f3a") + ne(0, 0, 12, 12, "#e4f5bf") + ne(0, 0, 7.5, 7.5, "#cbe89a") + [0, 60, 120, 180, 240, 300].map(a => put(ne(0, -5, 1.2, 2.1, "#fbfde6"), 0, 0, 1, a)).join("");
const tom = mid(tomato, 0.62);
const ginger = p("M-16 7c-4-6 1-11 6-10-3-6 0-12 5-11 4 0 5 5 4 9 3-2 6-2 8-1-1-5 2-10 6-9 5 1 5 7 2 11 4 5 1 12-6 12-3 0-5-1-7-3-4 7-15 9-18 2z", "#dda052") + l("M-8 0c2 1 3 3 3 5M-6-7c2 0 3 0 5-1M2 1c2 1 3 3 3 5M9-3c2 1 3 1 5 0", "#8f5722", 2) + e(-13, 6, 4.4, 5, "#ffe98a");
const pump = p("M-2-9c-1-3-2-5-4-6l5-3c3 2 4 5 4 9z", "#5e8f3a") + e(-9, 3, 7, 10.5, "#ef7f1d") + e(9, 3, 7, 10.5, "#ef7f1d") + e(0, 3, 7.5, 11.5, "#ff9a2e") + shine(-9, 2, 0.8);
const mintSprig = lf(0, 3, -66, 0.95, "#3fae74") + lf(0, 3, 66, 0.95, "#3fae74") + lf(0, 0, -26, 1, "#5cc28a") + lf(0, 0, 26, 1, "#5cc28a");

// store cupboard
const cinnamon = [[-4, 2, 18], [4, -1, -20]].map(([x, y, a]) => put(r(-4, -17, 8, 34, 3, "#b5642e") + l("M0-13v26", "#74371a", 1.9) + ne(0, -15, 1.9, 1.3, "#6b3214"), x, y, 1, a)).join("");
const oatFlake = e(0, 0, 6.2, 4.6, "#f1d7a0") + l("M-3.500 0h7", "#b78a4a", 1.6);
const oats = [[-7, -4, 25], [6, -6, -30], [0, 1, 8], [-9, 5, -20], [9, 4, 30], [1, 9, -6]].map(([x, y, a]) => put(oatFlake, x, y, 1.1, a)).join("");
const honey = l("M3-3L15-17", INK, 5.4) + l("M3-3L15-17", "#c98647", 3.2) + put(p("M-8-10H8c4 5 4 15 0 20H-8c-4-5-4-15 0-20z", "#ffb81f") + l("M-9.500-3.500H9.500M-9.500 3H9.500", "#b86a10", 2.2), -2, 3, 0.95, 45) + p("M-10 10c4 0 5 3 4 6s-6 3-7 0 0-5 3-6z", "#ffb81f");
const hazel = p("M0-14c3 3 13 5 13 15 0 9-7 13-13 13S-13 10-13 1c0-10 10-12 13-15z", "#b3652b") + p("M-12.500 5c6-5 19-5 25 0C11 11 6 14 0 14S-11 11-12.500 5z", "#f6d9a4") + l("M-7-3c1-3 4-5 6-6", "#efb884", 2.6);
const hazels = put(hazel, 8, -5, 0.72, 24) + put(hazel, -6, 3, 0.85, -14);
const nutPod = p("M-1-17C-8-18-11-11-8-5-7-2-7 0-9 4-12 12-7 18 0 18S12 12 9 4C7 0 7-2 8-5 11-11 7-18 0-17z", "#e2ab5c") + l("M-3-12v5M3-12v5M-4 4v6M1 6v7M5 3v5M-3-1h5", "#a26a28", 1.7);
const peanuts = put(nutPod, 6, -2, 0.8, 32) + put(nutPod, -5, 2, 0.88, -20);
const bar = put(r(-12, -15, 24, 30, 2.5, "#74402a") + l("M0-14V14M-11-5H11M-11 5H11", "#4a2314", 2) + l("M-9-12h5M3-12h5M-9-2h5M3-2h5M-9 8h5M3 8h5", "#c08a63", 1.8), 0, 0, 1, 14);
const biscuit = c(0, 0, 15, "#dfa254") + dots([[-6, -5], [3, -8], [8, 0], [-1, 1], [-8, 5], [4, 8]], 2.6, "#5a2e1b") + l("M-11-2c1-4 3-6 5-7", "#fff", 1.8, 0.55);
const toffee = (x: number, y: number, a: number): S => put(p("M-8-5L0-9 8-5 0-1z", "#f7bd62") + p("M-8-5L0-1V9L-8 5z", "#e2902c") + p("M8-5L0-1V9L8 5z", "#b9661a"), x, y, 1, a);
const toffees = toffee(-7, 5, 0) + toffee(8, 6, 0) + toffee(1, -6, 0);
const coffeeBean = p("M-9 2C-10-7-2-11 4-9S11 2 7 7-8 9-9 2z", "#5a2c17") + l("M-6 5C-2 3-2-1 1-3S4-6 5-7", "#d9a06a", 2.2);
const beans = put(coffeeBean, 6, -5, 1, 20) + put(coffeeBean, -5, 4, 1.1, -10);
const vanillaMark = l("M-13 14C-4 8 6-2 12-15M-7 16C2 10 12 2 17-10", "#4a2a1c", 3) + put([0, 72, 144, 216, 288].map(a => put(p("M0 1C-7-2-7-11 0-13 7-11 7-2 0 1z", "#fffbe0"), 0, 0, 1, a)).join("") + c(0, 0, 3.6, "#f0a01e"), -1, -1, 0.95);
const matcha = p("M-10-2C-6-13-2-15 0-15S6-13 10-2z", "#86b83a") + p("M-16-3H16C16 7 10 13 5 13H-5C-10 13-16 7-16-3z", "#3f4a52") + e(0, -3, 16, 3.6, "#5a6870") + p("M-11-3C-7-13-2-15 0-15S7-13 11-3C8-1-8-1-11-3z", "#8fc540");

// -- glasses -----------------------------------------------------------------------
const GLASS = "#e6f4f6";
const EDGE = "#7ba5b3";
const cube = (x: number, y: number, a: number, s = 10): S => put(`<rect x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" rx="2.4" fill="#fff" opacity=".62"/>` + nr(-s / 2 + 1.8, -s / 2 + 1.8, s * 0.4, s * 0.25, 1, "#fff", 0.95), x, y, 1, a);
const straw = (x1: number, y1: number, x2: number, y2: number, f: S, stripe = ""): S => {
  const d = `M${x1} ${y1}L${x2} ${y2}`;
  return l(d, "#7a3f33", 5) + l(d, f, 3.2) + (stripe ? `<path d="${d}" fill="none" stroke="${stripe}" stroke-width="3.2" stroke-dasharray="3 3.4"/>` : "");
};
/** Tall straight tumbler. `bands` colours the liquid from the top down. */
const tumbler = (bands: S[], st: S, inside = "", cubes = true): S => {
  const h = 41 / bands.length;
  return straw(29, 30, 37, 2, st) + p("M8 9h33l-1.500 50c0 4-30 4-30 0z", GLASS)
    + bands.map((f, i) => q(i === bands.length - 1 ? `M${10 + i * 0.2} ${17 + h * i}H${39 - i * 0.2}L37.700 58c0 3.200-26.400 3.200-26.400 0z` : `M${10 + i * 0.2} ${17 + h * i}H${39 - i * 0.2}l-.3 ${h + 0.4}H${10.3 + i * 0.2}z`, f)).join("")
    + ne(24.500, 17, 14.500, 2.500, lit(bands[0], 0.5)) + inside + (cubes ? cube(17.500, 24, -14) + cube(30, 28, 16) : "") + q("M12.500 21h3.800l1 34h-3.300z", "#fff", 0.5) + l("M8 9h33l-1.500 50c0 4-30 4-30 0z", EDGE, 1.8);
};
/** Curvy footed glass, filled with something thick and topped with a swirl. */
const curvy = (f: S, top: S, foot = "#cfe7ea", ripple = ""): S =>
  p("M13 57c4-2 7-3 8-6h8c1 3 4 4 8 6 3 4-1 4.500-12 4.500S10 61 13 57z", foot)
  + p("M9 17c0 6 5 9 4 14-2 4-5 7-4 12 1 7 8 10 16 10s15-3 16-10c1-5-2-8-4-12-1-5 4-8 4-14z", GLASS)
  + q("M11 18c0 5 5 8 4 13.500-2 4-4.500 7-3.700 11.500C12.500 49 18 51 25 51s12.500-2 13.700-8c.8-4.500-1.700-7.500-3.700-11.500C34 26 39 23 39 18z", f)
  + (ripple ? l("M16 28c5-4 10 4 18 0M13 40c7-5 15 4 24-1", ripple, 3.4) : "")
  + q("M13 21c1 3 4 6 4 10l-2.500 6c1-6-1-10-1.500-16z", "#fff", 0.55) + ne(15.500, 42.500, 1.7, 3.2, "#fff", 0.55)
  + p("M8 17C6 12 11 9 15 9.500 14 5 20 3 24 4.500 25 2 28 0 31-1 30 3 33 4 33 7 37 7 38 10 37 11.500 42 12 43 15 41 18 34 21 14 21 8 17z", top) + l("M14 14.500c6 3 14 2 20-1M21 9.500c3 1.500 6 1 9-.5", lit(top, top > "#eee" ? 0 : 0.55).replace(top, "#e3cfae"), 1.9);
/** Screw-top jar for the breakfast smoothies. */
const jar = (f: S, top: S, thread = "#d2504a", mark = ""): S =>
  straw(29, 30, 38, 0, "#fff3df", thread) + p("M12 17h27v4c4 2 5 5 5 9v26c0 7-37 7-37 0V30c0-4 1-7 5-9z", GLASS)
  + q("M14 21h23c4 3 5 5 5 9v25c0 5-33 5-33 0V30c0-4 1-6 5-9z", f) + mark + q("M11.500 31h4v21h-4z", "#fff", 0.45)
  + p("M12 14C10 8 16 6 20 7.500 23 3 31 4 32 8 38 7 41 11 39 15z", top) + r(9.500, 13.500, 32, 6.5, 2.4, thread);
/** Fluted diner glass with whipped cream. */
const diner = (f: S, topping: S, sauce = "", st = "#d2504a", drip = ""): S =>
  straw(31, 24, 42, -3, "#fff", st) + p("M12 58c4-2 9-3 9-7h9c0 4 5 5 9 7 2 4-3 4-13.500 4S10 62 12 58z", "#d5e9ee")
  + p("M7 21h37l-7 27c-1 5-22 5-23 0z", GLASS) + q("M9.500 23h32L35.300 47c-1 3.500-18.600 3.500-19.600 0z", f) + l("M17 24l4 25M25.500 24v26M34 24l-4 25", lit(f, 0.45), 1.9, 0.85) + q("M11.500 25h3.500l5 22h-2.500z", "#fff", 0.5)
  + (drip ? q("M9 23h33l-1.200 5c-1 4-3 4-3.500 0-.5-2-3-2-3 1 0 7-4 7-4.500 1 0-4-3-4-3 0 0 9-5 9-5 1 0-4-3-3-3 0-1 6-4 6-5-1l-.5-2c-1-1-2 0-2.500 1z", drip) : "")
  + put(swirl(0, 0, 1) + (sauce && l("M-11 5c6 5 15-3 22 1M-7-3c5 3 9-2 13 0", sauce, 2.6)), 25, 13, 1.12) + topping;
/** Round goblet for coolers. */
const goblet = (f: S, inside: S, st: S): S =>
  straw(30, 30, 41, 1, st) + p("M20 47h8v7c5 1 8 3 8 5.500 0 2-24 2-24 0C12 57 15 55 20 54z", "#cfe7ea") + p("M7 13h34c5 17-2 33-17 34C9 46 2 30 7 13z", GLASS) + q("M7.500 20h33c1.500 13-4 24-16.500 25C11.500 44 6 33 7.500 20z", f) + ne(24, 20, 16.500, 2.700, lit(f, 0.5)) + inside
  + q("M10 23h3.500c0 8 2 13 6 17-6-3-9.500-9-9.500-17z", "#fff", 0.6) + l("M7 13h34c5 17-2 33-17 34C9 46 2 30 7 13z", EDGE, 1.8);
/** Wide tumbler of iced tea with the tea tag hanging out. */
const tea = (st: S): S =>
  straw(34, 26, 43, 0, st) + p("M5 15h40l-5 43c-.5 4-29.500 4-30 0z", GLASS) + q("M7.500 22h35l-4.300 35.500c-.5 3-26 3-26.500 0z", "#c9742a") + q("M8.500 30l3 27c.5 2.500 26 2.500 26.500 0L41 34z", "#a9551a", 0.55)
  + cube(14, 20, -14, 12) + cube(27, 18, 12, 12) + cube(38, 22, -10, 10) + cube(24, 32, 24, 10) + l("M5 15h40l-5 43c-.5 4-29.500 4-30 0z", EDGE, 1.8)
  + l("M17 15c-1 8-2 14-2 20", "#fff6e2", 1.7) + r(9.500, 35, 12, 14, 2, "#fff6e2") + put(q("M0 5C-5 2-5-3 0-6 5-3 5 2 0 5z", "#5ea145"), 15.500, 42, 0.9);
/** Drinking jar with a handle: lemonade on ice. */
const mug = (f: S, inside: S, st: S): S =>
  straw(26, 26, 34, 0, st) + l("M10 27C-3 25-3 48 10 46", "#6b3f2c", 6) + l("M10 27C-3 25-3 48 10 46", "#cfe7ea", 3.4)
  + p("M12 11h30v6c4 2 5 5 5 9v29c0 7-39 7-39 0V26c0-4 1-7 4-9z", GLASS) + q("M10 25h35v30c0 5-35 5-35 0z", f) + ne(27.500, 25, 17.500, 2.800, lit(f, 0.5)) + inside + q("M12.500 28h4v24h-4z", "#fff", 0.55)
  + l("M12 11h30v6c4 2 5 5 5 9v29c0 7-39 7-39 0V26c0-4 1-7 4-9z", EDGE, 1.8) + r(9.500, 10, 35, 6, 2.4, "#dbe9ee");

const shard = (x: number, y: number, a: number, k = 1, f = "#fff"): S => put(p("M-5-3L1-6 6-1 3 5-4 4z", f, 'stroke-opacity=".45"'), x, y, k, a);

// -- the menu, by family: hero in front, second ingredient on the rim -----------------
const HERO: [number, number] = [44, 45];
const RIM: [number, number] = [11, 13];
const front = (s: S, k = 1, a = 0, x = HERO[0], y = HERO[1]): S => put(s, x, y, k, a);
const rim = (s: S, k = 0.62, a = 0, x = RIM[0], y = RIM[1]): S => put(s, x, y, k, a);

const juices: Record<string, S> = {
  applejuice: tumbler(["#f3b53a"], "#5ea145") + front(apple),
  cherrylemonade: tumbler(["#f7657a"], "#f8cf45") + rim(lemon, 0.68) + front(cherry, 1.02),
  carrotjuice: tumbler(["#f98a26"], "#5ea145") + front(carrot, 1.05, 28, 44, 43),
  tomatojuice: tumbler(["#d93a26"], "#fff3df") + front(tom, 1.02),
  appleginger: tumbler(["#eec35a"], "#d2504a") + rim(appleCut, 0.66) + front(ginger, 0.95),
  pearjuice: tumbler(["#dfe07a"], "#8a5a38") + front(pear, 1, 6, 44, 43),
  carrotorange: tumbler(["#fba52e", "#f77a22"], "#d2504a") + rim(carrot, 0.66, -30, 12, 13) + front(orange, 1.02),
  orangeberry: tumbler(["#fba233", "#f0553f"], "#fff3df") + rim(orange, 0.68) + front(strawb, 0.92),
  grapejuice: tumbler(["#8a46b0"], "#b7dc6a") + front(grapes, 1.02),
  beetapple: tumbler(["#b3235c"], "#fff3df") + rim(appleCut, 0.66) + front(beet, 0.95, 10, 44, 45),
  celeryjuice: put(celery, 15, 17, 1.05, -8) + tumbler(["#bfdc6e"], "#fff3df", "", true) + front(appleCut),
  greenjuice: put(kale, 13, 9, 1, -16) + tumbler(["#4f9a34"], "#f8cf45") + front(cuke),
  melonjuice: tumbler(["#f7566a"], "#5ea145") + front(melon, 1, -14),
  abcjuice: tumbler(["#f58a2c", "#d93a35", "#9a1f55"], "#5ea145", "", false) + rim(apple, 0.64, -8, 11, 14) + front(beet, 0.8, 14, 47, 47) + front(carrot, 0.72, 20, 32, 46),
  pineapplejuice: tumbler(["#ffd23c"], "#3d8fb0") + front(pine, 1.02, 8, 44, 41),
  pomegjuice: tumbler(["#c51f3f"], "#f8cf45") + front(pomeg),
  kiwijuice: tumbler(["#9acb3c"], "#8a5a38") + rim(lime, 0.68) + front(kiwi),
  tropicaljuice: tumbler(["#ffd23c", "#fba02e", "#f3702a"], "#e26a9a", "", false) + rim(pineWedge, 0.8, -20, 12, 12) + front(mango, 1, 0, 44, 42) + front(orange, 0.56, 0, 27, 53),
};

const smoothies: Record<string, S> = {
  strawbananasmoothie: curvy("#f78fa2", "#ffd3d6") + rim(nana, 0.66, -30, 12, 11) + front(strawb, 0.95),
  bluebsmoothie: curvy("#8d86d8", "#c9c6f3", "#bcd3ee") + front(blueberries, 1),
  cherryvanilla: curvy("#fbe3c4", "#fffaf0", "#f3c0c4", "#e2566c") + rim(vanillaMark, 0.66, 0, 11, 12) + front(cherry, 1.02),
  berryblast: curvy("#b93f8e", "#f0b8dc", "#d9c3ea", "#f283b5") + rim(strawb, 0.72, -24, 10, 13) + front(put(blueberry, 9, -9, 1.05) + put(rasp, -5, -2, 0.85, -12) + put(blueberry, 8, 7, 1.05)),
  raspsmoothie: curvy("#f0527f", "#ffc0d0") + front(rasp, 1.1, 10, 44, 45),
  peachsmoothie: curvy("#ffb67c", "#ffe3c2", "#ffd9c0") + front(peach),
  blackbsmoothie: curvy("#7a3f7e", "#c79ac6", "#cfe7ea") + rim(nanaSlice, 1.05) + front(black, 1.05, 8),
  beetsmoothie: curvy("#c22a68", "#f3a5c0", "#cfe7ea") + rim(rasp, 0.72, -10, 10, 13) + front(beet, 0.95, 10),
  pearginger: curvy("#e4dc94", "#fbf6d2", "#d3e6b5") + rim(ginger, 0.66, 0, 11, 13) + front(pear, 1, 6, 44, 43),
  matchasmoothie: curvy("#a3c95c", "#e3f0bd", "#cfe7ea") + rim(nana, 0.66, -30, 12, 11) + front(matcha, 0.98, 0, 44, 48),
  avosmoothie: curvy("#bdd67a", "#ecf4c8", "#cfe7ea") + front(avo, 1, 12, 44, 44),
  kiwismoothie: curvy("#8cc244", "#d5ec9f", "#cfe7ea") + rim(appleCut, 0.66) + front(kiwi),
  mangococo: curvy("#ffbd3e", "#fffaf0", "#cfe7ea", "#fff3d2") + rim(coco, 0.7, -10, 11, 13) + front(mango, 1.02, 0, 44, 44),
  papayasmoothie: curvy("#ff9460", "#ffdcc0", "#cfe7ea") + rim(lime, 0.68) + front(papaya, 1, 14, 44, 44),
  passionsmoothie: curvy("#ffc63a", "#ffeeb0", "#d9c3ea") + rim(mango, 0.66, 0, 11, 13) + front(passion),
};

const breakfast: Record<string, S> = {
  oatsmoothie: jar("#f3dfae", "#fff3d0", "#4f8f95") + front(nana, 1.05, -8, 44, 40) + front(oats, 0.72, 0, 40, 54),
  pumpkinsmoothie: jar("#f29a45", "#ffe2b8", "#5ea145") + rim(cinnamon, 0.72, -14, 13, 9) + front(pump, 1.02),
  carrotcakesmoothie: jar("#ffe9c6", "#fffdf8", "#3f8f9a", [[21, 28, 20], [33, 27, -30], [19, 38, -10], [27, 35, 40], [21, 50, 30], [30, 54, -20], [18, 57, 10], [28, 45, 0]].map(([x, y, a]) => put(l("M-2 0h4", "#ee7a22", 2.6), x, y, 1, a)).join("")) + rim(cinnamon, 0.72, -14, 13, 9) + front(carrot, 1.05, 28, 44, 43),
  coffeesmoothie: jar("#a8754a", "#ecd2ae", "#5a3a2c") + rim(nana, 0.66, -30, 13, 10) + front(beans, 1.1),
  honeyoatshake: jar("#f3d9a2", "#fff3d0", "#e2902c") + front(oats, 0.66, 0, 50, 55) + front(honey, 1.2, 0, 42, 42),
};

const topCherry = l("M22 1C22-3 24-6 27-7", INK, 2.6) + c(21, 3, 4.6, "#d5293c") + ne(19.500, 1.500, 1.4, 1.4, "#fff", 0.7);
const shakes: Record<string, S> = {
  chocshake: diner("#8a5233", topCherry, "#5a2a16", "#d2504a", "#5a2a16") + front(bar, 0.92, 0, 46, 45),
  vanillashake: diner("#fdeebb", topCherry, "", "#5f94c9") + front(vanillaMark, 1.05, 0, 45, 45),
  berryshake: diner("#f897a8", put(strawb, 22, 2, 0.6, -14), "#e2413f") + front(strawb, 0.98, 6, 46, 46),
  caramelshake: diner("#ecbf7d", "", "#d9801c", "#e2902c", "#d9801c") + front(toffees, 0.95, 0, 46, 47),
  chocbananashake: diner("#a86f48", put(bar, 14, 5, 0.6, -24), "#5a2a16", "#f0b92c", "#f7d45a") + front(nana, 1.12, 0, 46, 45),
  cookieshake: diner("#dcc3a0", put(biscuit, 13, 5, 0.66), "", "#5a3a2c") + dots([[15, 30], [22, 37], [31, 29], [20, 45], [28, 44]], 1.9, "#5a2e1b") + front(biscuit, 1, 0, 46, 46),
  peanutshake: diner("#deb06c", put(nanaSlice, 13, 6, 1) + put(nanaSlice, 24, 2, 1), "#b5702a", "#3f8f9a") + front(peanuts, 0.98, 0, 46, 46),
  hazelshake: diner("#6f3d26", put(bar, 14, 5, 0.6, -24), "#5a2a16", "#5ea145") + front(hazels, 1.05, 0, 46, 46),
};

const umbrella = (x: number, y: number, a: number, k = 1): S => put(l("M0 0V20", INK, 3.6) + l("M0 0V20", "#e8bd6c", 1.8) + p("M-13 2C-10-9 10-9 13 2 9-1 6-1 4 2 1-1-1-1-4 2-6-1-9-1-13 2z", "#e8506a") + q("M-4 1C-5-3-3-6 0-6.500 3-6 5-3 4 1 1-1.500-1-1.500-4 1z", "#ffe08a"), x, y, k, a);

const others: Record<string, S> = {
  peachicedtea: tea("#f48a5b") + front(peach, 0.98, 0, 46, 46),
  berryicedtea: tea("#5f94c9") + front(put(rasp, 5, -7, 0.78, 16) + put(rasp, -4, 5, 0.85, -12), 1, 0, 46, 46),
  melonmint: goblet("#f7647a", cube(16, 26, -14) + cube(31, 31, 16), "#5ea145") + put(mintSprig, 13, 13, 1, -12) + front(melon, 1, -14, 44, 46),
  cucumbercooler: goblet("#cfe89a", cube(16, 27, -14) + cube(31, 24, 16), "#f8cf45") + rim(lemon, 0.7, 0, 11, 13) + front(put(cuke, 6, -5, 0.78) + put(cuke, -5, 5, 0.82), 1, 0, 44, 46),
  pinklemonade: mug("#f98a9c", cube(20, 30, -14) + cube(35, 27, 16) + cube(24, 43, 20), "#fff3df") + rim(lemon, 0.7, 0, 14, 12) + front(strawb, 0.92, 6, 46, 47),
  mintlemonade: mug("#f9ec92", cube(20, 30, -14) + cube(35, 27, 16) + cube(24, 43, 20), "#5ea145") + put(mintSprig, 17, 13, 1.1, -10) + front(lemon, 0.98, 0, 46, 47),
  icecreamfloat: straw(36, 20, 47, -7, "#fff", "#f0b92c") + scoop(16, 18, 12, "#fff0bd") + scoop(37, 18, 12, "#fff0bd") + scoop(26, 13, 13.5, "#fff7da") + p("M46 25c14-3 14 24-2 21", "none", 'stroke-width="6.4"') + l("M46 25c14-3 14 24-2 21", "#dff0f3", 4) + p("M8 17h38l-3 41c0 4-32 4-32 0z", GLASS) + q("M10.500 24h33l-2.500 33.500c0 3-28 3-28 0z", "#ffe85f")
    + p("M8 22c2-4 7-3 9-1.500 3-3 8-2 10 0 3-2 7-2 9 0 3-1.500 8-1.500 10 1.500 0 4-4 5-7 3.500-3 3-8 2-11 .5-3 2-8 2-11 0-4 1.500-8 0-9-4z", "#fffdf2") + dots([[33, 33], [37, 41], [31, 46], [36, 52], [27, 36], [28, 54]], 1.5, "#fffbe0") + q("M13 29h4l1.500 25h-3.500z", "#fff", 0.6) + l("M8.400 22L11 58c0 4 32 4 32 0l2.600-36", EDGE, 1.8) + put(lemon, 24, 46, 0.78),
  fruitpunch: l("M44 24L57 2", INK, 5.4) + l("M44 24L57 2c2-2 4-1 4 2", "#dfe9ec", 3) + p("M24 50h16v4c5 1 8 3 8 5 0 3-32 3-32 0 0-2 3-4 8-5z", "#cfe7ea") + p("M3 24h58c0 17-12 27-22 28H25C15 51 3 41 3 24z", GLASS) + q("M5 27h54c-1 14-11 22-20.500 23h-13C16 49 6 41 5 27z", "#f2553c") + e(32, 24, 29, 9, "#eaf5f6") + ne(32, 25, 25, 6.8, "#ff7a45")
    + put(orange, 19, 22, 0.74) + put(orange, 45, 25, 0.66) + put(cherry, 33, 18, 0.86) + q("M9 33c2 7 6 11 11 13-7-2-12-7-13-14z", "#fff", 0.6) + l("M28 39l5-3M40 42l4-4", "#fff", 2.4, 0.5),
  slushy: straw(28, 20, 40, -4, "#5f94c9") + p("M8 24C6 12 14 6 25 6S44 12 42 24z", "#f04a5c") + shard(15, 18, 10, 0.85, "#ffc3c8") + shard(27, 13, 60, 0.85, "#ffb0b8") + shard(35, 19, -20, 0.85, "#ffc3c8") + shard(23, 21, 140, 0.8, "#ff9aa5")
    + p("M8 25h34l-5 34c-.5 3.500-23.500 3.500-24 0z", "#e02f48") + dots([[15, 34], [23, 31], [31, 35], [19, 43], [28, 46], [21, 54], [35, 29]], 1.9, "#ffb9c0") + q("M11.500 28h3.500l4 28h-2.500z", "#fff", 0.45) + r(5.500, 22, 39, 5.5, 2.6, "#fff") + front(cherry, 1.02, 0, 45, 45),
  orangefizz: tumbler(["#ffcf3f", "#fb9a2c", "#ee5a35", "#c51f3f"], "#c51f3f", "", false) + cube(17.500, 24, -14) + cube(30, 28, 16) + rim(orange, 0.86, 0, 12, 13) + front(pomeg, 0.98),
  mocktail: straw(34, 26, 42, 2, "#5ea145") + put(mintSprig, 17, 17, 1.25, -8) + shard(12, 22, 10, 1.1) + shard(22, 20, 70, 1.1) + shard(33, 21, -20, 1.1) + shard(41, 23, 40, 0.9) + p("M5 24h43l-3 33c0 5-37 5-37 0z", GLASS) + q("M7.500 26h38l-2.700 31c0 3.500-32.600 3.500-32.600 0z", "#d8eeb0")
    + shard(14, 31, 20) + shard(25, 29, 80) + shard(37, 31, -10) + shard(31, 40, 30) + lf(18, 54, -50, 0.85, "#3fae74") + lf(23, 44, 40, 0.8, "#5cc28a") + q("M9.500 30h3.500l1.500 24h-3z", "#fff", 0.6) + l("M5 24h43l-3 33c0 5-37 5-37 0z", EDGE, 1.8) + front(lime, 1, 0, 46, 47),
  passionfizz: straw(29, 24, 39, -2, "#8a4a78") + l("M40 24c14-3 14 20-3 18", "#6b3f2c", 6) + l("M40 24c14-3 14 20-3 18", "#cfe7ea", 3.4) + p("M20 48h10v5c5 1 9 3 9 5.500 0 3-28 3-28 0C11 56 15 54 20 53z", "#cfe7ea") + p("M6 15h38c2 20-6 33-19 34C12 48 4 35 6 15z", GLASS) + q("M7.500 21h35c1 15-6 25.500-17.500 26C13.500 46.500 6.500 36 7.500 21z", "#ffc832") + ne(25, 21, 17.500, 2.800, "#ffe894") + cube(17, 26, -14) + cube(31, 25, 14)
    + [[14, 34], [22, 38], [28, 34], [20, 30], [25, 43]].map(([x, y], i) => put(ne(0, 0, 1.4, 2.1, "#2f1f1a"), x, y, 1, i * 50)).join("") + q("M9.500 24h3.500c0 9 2 14 6 18-6-3-9.500-9-9.500-18z", "#fff", 0.6) + l("M6 15h38c2 20-6 33-19 34C12 48 4 35 6 15z", EDGE, 1.8) + front(passion, 1, 0, 45, 46),
  sunsetcocktail: umbrella(43, 6, 24, 1) + p("M27 42h8v11c6 1 10 3 10 5.500 0 3-28 3-28 0C17 56 21 54 27 53z", "#cfe7ea") + p("M4 14h54c1 16-10 28-27 29C14 42 3 30 4 14z", GLASS) + q("M5.500 20h51c-.3 5-2 9-4.500 12H10C7.500 29 6 25 5.500 20z", "#ffbb33") + q("M9 30h44c-5 6-12 10.500-22 11-10-.5-17-5-22-11z", "#e0344a") + q("M7 27h48l-3 5H10z", "#fb7f35")
    + shard(14, 18, 10, 1) + shard(25, 17, 60, 1.05) + shard(36, 18, -20, 1) + shard(47, 19, 40, 0.95) + q("M9 23h3.500c1 6 4 10 8 13-6-2-11-7-11.500-13z", "#fff", 0.55) + l("M4 14h54c1 16-10 28-27 29C14 42 3 30 4 14z", EDGE, 1.8) + put(mango, 13, 11, 0.72) + put(pomeg, 47, 47, 0.8),
  yogparfait: l("M40 22L53-3", INK, 6.4) + l("M40 22L53-3", "#dfe9ec", 4) + put(rasp, 16, 11, 0.82, -18) + put(rasp, 38, 11, 0.82, 18) + put(rasp, 27, 7, 0.95)
    + p("M10 20h34v5c4 2 6 5 6 9v23c0 6-46 6-46 0V34c0-4 2-7 6-9z", GLASS) + q("M11.500 22h31v4c4 2 6 5 6 8v7H5.500v-7c0-3 2-6 6-8z", "#ffffff") + q("M5.500 36c6-3 9 3 15 0s9 3 15 0 9 1 13-1v9H5.500z", "#ea4476") + q("M5.500 43h43v8h-43z", "#ffffff") + q("M5.500 50h43v7c0 5-43 5-43 0z", "#dda74f") + dots([[11, 53], [18, 56], [25, 53], [32, 56], [39, 53], [45, 56]], 1.9, "#fdeabb")
    + q("M8 33h3.800v20H8z", "#fff", 0.65) + r(7, 18.500, 40, 6, 2.4, "#cfe7ea"),
  smoothiebowl: p("M3 28h58c0 17-11 28-20 29H23C14 56 3 45 3 28z", "#f0b44a") + q("M9 38c2 8 7 13 12 14-9-1-14-7-15-14z", "#fff", 0.4) + e(32, 27, 29, 14, "#fff6e2") + ne(32, 28, 25, 11, "#8464d6") + l("M12 30c5 5 13 7 21 6", "#c3b0f2", 2.8)
    + [[14.500, 23], [23, 19.500], [32, 17.500]].map(([x, y]) => put(nanaSlice, x, y, 0.95)).join("") + [[43, 32, 20], [48, 27, -30], [50, 33, 40], [44, 25, 0], [53, 23, 60], [43, 37, -20]].map(([x, y, a]) => put(p("M-4-1C-3-4 3-4 4-1S2 4-1 3.500-5 2-4-1z", "#d9953f"), x, y, 1, a)).join("") + put(blueberry, 45, 16, 0.85) + put(blueberry, 34, 26, 0.85),
};

export default { ...juices, ...smoothies, ...breakfast, ...shakes, ...others } as Record<string, S>;
