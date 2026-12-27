// Desserts, cakes and trays. Pens and shared parts are in kit.ts.
import { INK, at, bananaSlice, c, croissantBody, dots, e, l, lemonSlice, ne, stand, nr, p, q, r, scoop, swirl } from "./kit.ts";
import type { S } from "./kit.ts";

// -- parts for this file ---------------------------------------------------------
/** Place a part drawn about 0,0. */
const put = (s: S, x: number, y: number, k = 1, a = 0): S => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})">${s}</g>`;
const dish = (rim: S, inner = "#fff", y = 50, rx = 30, ry = 9.5): S => e(32, y, rx, ry, rim) + ne(32, y - 1.2, rx - 6, ry - 3.2, inner);
/** The front half of a cake's rim, as a curve from left to right. */
const arc = (x: number, y: number, rx: number, ry: number): S => `c0 ${ry * 1.33} ${rx * 2} ${ry * 1.33} ${rx * 2} 0`;
/** Round cake layer: top centre at x, y. */
const tier = (x: number, y: number, rx: number, ry: number, h: number, side: S, top = side): S =>
  p(`M${x - rx} ${y}v${h}${arc(x, y, rx, ry)}v${-h}z`, side) + e(x, y, rx, ry, top);
/** Stripe round the side of a cake. */
const band = (x: number, y: number, rx: number, ry: number, f: S, sw = 3): S => l(`M${x - rx + 1.2 + sw / 2} ${y + 0.6}c2 ${ry * 1.3} ${rx * 2 - 6.4 - sw} ${ry * 1.3} ${rx * 2 - 2.4 - sw} 0`, f, sw);
/** Icing over the top of a cake, running down in drips of the given lengths. */
const icing = (x: number, y: number, rx: number, ry: number, f: S, drips: number[]): S => {
  const n = drips.length, on = (i: number) => { const t = Math.PI * (i / n); return [x - rx * Math.cos(t), y + ry * Math.sin(t)]; };
  const d = drips.map((len, i) => { const [ax] = on(i), [bx, by] = on(i + 1), my = on(i + 0.5)[1] + len, dw = (bx - ax) * 0.08; return `C${(ax + dw).toFixed(1)} ${my.toFixed(1)} ${(bx - dw).toFixed(1)} ${my.toFixed(1)} ${bx.toFixed(1)} ${(by + 1.5).toFixed(1)}`; }).join("");
  return p(`M${x - rx} ${y}${d}L${x + rx} ${y}A${rx} ${ry} 0 0 0 ${x - rx} ${y}z`, f);
};
/** Plain cheesecake: a crumbly brown base under a tall filling. */
const cheese = (f: S): S => tier(32, 43, 24, 7, 7, "#b9763a") + dots([[13, 50], [21, 54.500], [31, 56], [42, 55], [51, 50.500]], 1.200, "#7d4a20") + tier(32, 26, 23.500, 7.500, 17, f);
const berry = p("M0 9C-7 6-9-1-7-5c2-4 12-4 14 0 2 4 0 11-7 14z", "#e5403e") + dots([[-3.500, -1], [3.500, -1], [0, 3]], 1, "#ffd98a") + p("M0-4c-3 2-6 1-7-1 3 0 4-2 5-3h4c1 1 2 3 5 3-1 2-4 3-7 1z", "#5ea145");
const halfBerry = p("M0 9C-7 6-9-1-7-5c2-4 12-4 14 0 2 4 0 11-7 14z", "#e5403e") + q("M0 6C-4 3-5-1-4-3c1-2 7-2 8 0 1 2 0 6-4 9z", "#ffb3a6") + q("M0 3c-2-2-2-4 0-5 2 1 2 3 0 5z", "#fff3ea");
const cherry = l("M0-4C1-9 3-12 7-14", "#4d7a35", 2.2) + c(0, 1, 5.5, "#c9283b") + ne(-1.8, -1, 1.500, 1.800, "#fff", 0.7);
const leafP = p("M0 0C-6-4-6-12 0-17 6-12 6-4 0 0z", "#5ea145") + l("M0-2v-10", "#3f7a33", 1.4);
const sprig = (x: number, y: number, k = 1): S => put(leafP, x, y, k, -48) + put(leafP, x, y, k, 48) + put(leafP, x, y, k * 0.9, 0);
const walnut = p("M0-6.500c3-3 7-2 8 1 3 1 3 5 1 7 0 4-5 6-9 4-4 2-9 0-9-4-2-2-2-6 1-7 1-3 5-4 8-1z", "#bd7a3c") + l("M0-6V5.500M0-2l-5-2.500M0 2.500l-5.500 1M0-2l5-2.500M0 2.500l5.500 1", "#5f3010", 1.600);
const bun = p("M-9.500 4c-3-5 0-9 3-9 1-5 11-6 13-1 4 0 6 6 3 10-3 5-16 5-19 0z", "#e2a24c") + q("M-6-1c1-4 4-5 7-5-2 2-4 3-5 6-1 1-2 1-2-1z", "#fff", 0.45);
const mango = p("M-4 10C-10 1-5-9 4-12c5 7 4 16-1 22z", "#ffb52a") + l("M-3 5c-2-5 0-9 4-12", "#ffe08a", 2);
const bonbon = (f: S, line: S): S => p("M-6 3c0-9 12-9 12 0 0 3-12 3-12 0z", f) + l("M-3-1.500c2 2 4-2 6 .5", line, 1.500);
const brownie = (W: number, h: number): S => p(`M${-W} 0L${-W * 0.35} -7H${W}L${W * 0.55} 0z`, "#8a5233") + p(`M${-W} 0h${W * 1.55}v${h}h${-W * 1.55}z`, "#5b3020") + p(`M${W * 0.55} 0L${W}-7v${h}l${-W * 0.45} 7z`, "#4a2417");
const ring = p("M-9 0a9 6 0 1 0 18 0a9 6 0 1 0-18 0zM-3 0a3 2 0 1 1 6 0a3 2 0 1 1-6 0z", "#ffd83f", 'fill-rule="evenodd"') + l("M-7-1l2 0M-4-4l1 1.500M4-4l-1 1.500M7-1l-2 0M4 4l-1-1.500M-4 4l1-1.500", "#d99a1c", 1.400);
/** Ridged churro stick standing on 0,0. */
const churro = (h: number): S => r(-4, -h, 8, h, 4, "#d08a3c") + l(`M-1.300 ${-h + 4}V-3M1.700 ${-h + 4}V-3`, "#8f5120", 1.400) + dots([[-2.500, -h + 7], [2.500, -h + 11], [0, -h + 16]], 0.8, "#fff");
/** Peaky white meringue, 48 wide, base at y = 0. */
const nest = p("M-26-3c-3-5 0-10 5-10-1-4 4-6 7-4 1-5 8-5 10-1 2-4 8-4 9 0 3-3 8-2 9 2 5-2 9 1 7 5 5 0 7 5 4 9-3 7-48 7-51-1z", "#fffaf0") + l("M-20-5c2 2 5 2 7-1M-6-3c3 2 7 2 9-1M10-4c3 2 6 1 8-1", "#dcc9a8", 1.800);

// The last line of a put( ) here moves and sizes the whole drawing to sit inside the square.
export default {
  // Five pancakes high, syrup down the front, strawberries on top and banana round the plate.
  grandpancakes: put(
    dish("#7fb2c4", "#eef6f8", 52, 31, 10) + [49, 43, 37, 31, 25].map(y => p(`M11 ${y - 3}c0-7 42-7 42 0v4c0 7-42 7-42 0z`, "#d9914a") + ne(32, y - 3, 19, 4.200, "#f3c67d")).join("") +
    icing(32, 22, 20, 5.500, "#a34e12", [10, 21, 12, 25, 9, 17]) + ne(24, 20, 7, 1.500, "#fff", 0.45) +
    bananaSlice(16, 19) + bananaSlice(48, 19) + put(berry, 24, 13, 0.95, -18) + put(berry, 40, 13, 0.95, 18) + put(berry, 32, 9.500, 1.05) + bananaSlice(10, 53) + bananaSlice(54, 53),
    0.6, 1.1, 0.981),

  // Cheesecakes: a biscuit base, a thick pale filling, and something different on each.
  choccheesecake: put(
    stand(52) + cheese("#a9714c") + icing(32, 26, 23.500, 7.500, "#4a2115", [9, 15, 7, 13, 8, 16, 7]) + ne(23, 23.500, 7, 1.700, "#fff", 0.35) +
    swirl(18, 19, 0.480) + swirl(46, 19, 0.480) + swirl(32, 23, 0.550) + p("M29 14L33 0l9 4-4 13z", "#7a4427") + l("M34 4l6 2.500", "#b98a72", 1.600) + p("M22 15l1-11 7 1 0 11z", "#5b2f1e"),
    0.6, 1.5, 0.980),
  vanillacheesecake: put(
    stand(52) + cheese("#fff4d8") + ne(32, 26, 21, 6, "#f0c878") + ne(32, 26.500, 17.500, 4.600, "#ffe9b8") +
    l("M13 22c10-6 22-2 38-9", "#4a2a18", 3.200) + [0, 72, 144, 216, 288].map(a => put(p("M0 0C-6-4-5-12 0-14 5-12 6-4 0 0z", "#fffdf4"), 34, 17, 1, a)).join("") + c(34, 17, 3.600, "#f6b92e"),
    0.6, 1.5, 0.980),
  lemoncheesecake: put(
    stand(52) + cheese("#fff8dc") + icing(32, 26, 23.500, 7.500, "#ffd93b", [6, 10, 6, 11, 7, 9, 6]) + ne(20, 24.500, 5, 1.500, "#fff", 0.7) +
    lemonSlice(23, 16, 0.950) + lemonSlice(42, 16, 0.950) + lemonSlice(32, 21, 1.050) + put(leafP, 32, 10, 0.62, -35) + put(leafP, 33, 10, 0.62, 40),
    0.6, 1.5, 0.980),

  // Two golden sponges with thick jam and cream between.
  victoria: put(
    stand(52) + tier(32, 40, 23, 6, 9, "#e9b65c", "#f6d58c") + p("M8 36c-1 4 1 8 4 7 2 3 5 5 8 3 2 3 6 4 8 2 3 2 6 2 8 0 3 2 6 1 8-2 3 2 6 0 8-3 3 1 5-3 4-7z", "#fffaf0") +
    p("M8 30c0 5 1 8 4 8 2 0 3 4 6 4s3-3 6-3 3 5 6 5 3-4 6-4 3 3 6 3 3-5 6-5 8-3 8-8z", "#cf2a3a") + tier(32, 19, 24, 7, 11, "#e9b65c", "#f6d58c") + ne(32, 18.500, 20, 5, "#fff", 0.85) + put(berry, 32, 10, 1.1) + put(leafP, 38, 17, 0.6, 70),
    1.5, 0.5, 0.955),

  // Wide crisp meringue heaped with cream and strawberries.
  pavlova:
    dish("#e79aa6", "#fdeef0", 50) + put(nest, 32, 50, 1.080) + p("M12 32c0-7 8-10 20-10s20 3 20 10c0 5-4 3-6 6s-5 0-8 3-6-1-9 0-5-2-8-3-9 0-9-6z", "#fffdf8") +
    put(halfBerry, 17, 27, 0.95, -30) + put(halfBerry, 47, 27, 0.95, 30) + put(berry, 27, 25, 1, -10) + put(berry, 38, 25, 1, 12) + put(berry, 32, 13, 1.1) + l("M18 36c1 3 0 5 1 8M31 37c1 3-1 5 0 8M45 36c0 3 1 4 0 7", "#d5283c", 2.600) + put(leafP, 41, 17, 0.6, 60),

  // A slice: dark sponge, cream and cherries.
  blackforest: put(
    stand(53) + p("M5 27v23l50 6V31z", "#5b2f1e") + p("M5 32.500v5l50 4.500v-5zM5 43v4.500l50 5.500v-5z", "#fffaf0") + dots([[15, 36], [27, 37.300], [39, 38.300], [50, 39.300], [20, 46.800], [33, 48.300], [46, 49.800]], 2.500, "#c9283b") +
    p("M55 31L24 14C13 15 6 20 5 27z", "#fffaf0") + p("M5 27c2 5 5 1 8 3s5 2 8 0 5 4 8 2 5 2 8 1 5 3 8 1 6 2 10-3L5 27z", "#fffaf0") + l("M34 25l4 1M40 28l4-1M22 26l3-2M12 24l3-1", "#5b2f1e", 2.200) + swirl(24, 15, 0.720) + put(cherry, 24, 5.500, 1.150),
    4.9, 10.6, 0.846),

  // A heap of filled buns under chocolate sauce.
  profiteroles: put(
    dish("#5a86a8", "#e6eff4", 53) + [[13, 44], [51, 44], [22, 28], [42, 28], [32, 47], [32, 14]].map(([x, y]) => put(p("M-9 5c0 7 18 7 18 0z", "#cf8a38") + p("M-10.500 3c-1.500 5 3 6 5 4 2 2.500 4 2.500 5.500 0 2 2.500 4 2.500 5.500 0 2 2 6.500 1 5-4z", "#fffaf0") + put(bun, 0, -3.500, 1, 0), x, y, 1.050)).join("") +
    p("M22 10c2-8 18-9 20 0 0 5 5 5 8 10 3 3 2 8-1 7s-2-4-4-4-1 5-3.500 5-2.500-5-5-5-1 12-4 12-2-10-4.500-10-1 5-3.500 5-1.500-6-4-6-2 3-4 1 1-6 3-8 3-3 3-7z", "#5a2a1a") + q("M26 9c2-4 6-5 10-4-4 1-6 3-7 6-1 1-4 0-3-2z", "#fff", 0.5),
    0.5, 1.1, 0.981),

  // A square cut from the tray: cream, coffee-dark sponge, cocoa on top.
  tiramisu:
    dish("#d2604a", "#fbe7dc", 51) + p("M7 25l18-10 32 5v25L41 56 7 48z", "#fff3d8") + p("M7 31l34 7 16-11v7L41 45 7 38zM7 43l34 7 16-11v5L41 56 7 48z", "#8a5230") + l("M12 35l5 1M23 37l5 1M34 39.500l4 1M46 38l3-2M12 46l5 1M24 49l5 1M47 48.500l3-2", "#5b2f1a", 2) +
    p("M7 25l18-10 32 5-16 12z", "#6b3b22") + dots([[18, 24], [25, 20], [33, 26], [40, 22], [46, 21], [30, 19]], 1.100, "#b57a4c") + swirl(33, 14, 0.620) + put(p("M-6 0c0-5 12-5 12 0s-12 5-12 0z", "#7a4427") + l("M-5 0c3-2 6 2 10 0", "#3d1f12", 1.500), 48, 17, 0.8, -20),

  // The tallest glass in the shop.
  glory: put(
    l("M44 24L58 2", "#8a6a4a", 4.600) + l("M44 24L58 2", "#dfe9ec", 2.600) + r(11, 1, 7.500, 24, 1.500, "#dba35c", 'transform="rotate(-18 15 13)"') + l("M13 7l5-1.500M15 13l5-1.500", "#9a5f28", 1.500) + scoop(24, 22, 10, "#fff3cd") + scoop(41, 22, 10, "#ef6b80") + swirl(32, 14, 0.820) + put(berry, 32, 3.500, 0.72) +
    p("M13 21h38l-10 31h3c5 1 7 8 5 9H15c-2-1 0-8 5-9h3z", "#e4f3f5") + q("M15.500 24h33l-2 6h-29z", "#fff3cd") + q("M17.500 30h29l-2.300 7H19.800z", "#e23b48") + q("M19.800 37h24.400l-2 6H21.800z", "#fffaf0") + q("M21.800 43h20.400L39.500 51h-15z", "#f48a9b") + dots([[23, 33.500], [32, 34], [41, 33.500]], 1.400, "#ffd98a") + q("M17.500 24h4l7 27h-2.500z", "#fff", 0.6),
    -0.4, 3.5, 0.966),

  // Iced gable, chocolate door, sugar windows.
  gingerhouse:
    ne(32, 58, 30, 5, "#fff") + e(32, 57, 29, 5.500, "#fffaf0") + r(42, 6, 8, 16, 1, "#a9602a") + p("M40 7c0-4 12-4 12 0 0 3-12 3-12 0z", "#fffaf0") + p("M12 32L32 12l20 20v25H12z", "#c47a35") +
    p("M32 3L3 32c-1 4 4 7 7 4l22-21 22 21c3 3 8 0 7-4z", "#fffaf0") + l("M8 32L32 8.500 56 32", "#c9d9e2", 1.400) + dots([[11, 29.500], [18, 22.500], [25, 16], [39, 16], [46, 22.500], [53, 29.500]], 2.300, "#e4452f") + dots([[14.500, 26], [21.500, 19.500], [32, 9.800], [42.500, 19.500], [49.500, 26]], 1.900, "#5ea145") +
    p("M26 57V42c0-7 12-7 12 0v15z", "#5b2f1e") + l("M32 38v18M27 46h10", "#8a5233", 1.400) + r(15.500, 38, 7.500, 8, 1.500, "#ffd860") + r(41, 38, 7.500, 8, 1.500, "#ffd860") + l("M19.200 38.500v7M44.700 38.500v7", "#fff", 1.600) + c(32, 26, 4, "#e4452f") + l("M29.500 26c1-2 4-2 5 0", "#fff", 1.600) + l("M13 53q2.500-3 5 0t5 0M41 53q2.500-3 5 0t5 0", "#fff", 2.200),

  // Turned-out custard with an amber top, sitting in its caramel.
  cremecaramel: put(
    dish("#6fa9a4", "#f1faf8", 50) + ne(32, 49, 24, 7, "#b85f12") + ne(18, 50, 5, 1.300, "#f3b45c") + p("M10 47l6-26c3-8 29-8 32 0l6 26c-3 7-41 7-44 0z", "#ffe39a") + q("M14 45l5-20h4l-2 24c-4-1-7-2-7-4z", "#fff", 0.6) +
    icing(32, 21, 16, 5.500, "#c56a14", [7, 14, 8, 17, 7]) + ne(27, 19, 7, 1.700, "#ffd08a", 0.9) + swirl(32, 13, 0.560) + sprig(32, 7, 0.55),
    0.0, 2.7, 1.000),

  // Three little scorched tarts.
  custardtart:
    dish("#4c86a8", "#e4f0f6", 50) + [[32, 21], [17, 39], [47, 39]].map(([x, y]) => put(p("M-15 0l4 11c2 4 20 4 22 0l4-11z", "#c9822f") + l("M-9 5l2 7M-3 6l1 8M3 6l-1 8M9 5l-2 7", "#8f5120", 1.600) + e(0, 0, 15, 8.500, "#e8ab54") + ne(0, 0, 11.500, 5.800, "#ffd84a") + ne(-4, -1.500, 3.500, 1.600, "#a8541a", 0.85) + ne(4, 1.500, 3, 1.400, "#a8541a", 0.85) + ne(3.500, -3, 2, 0.9, "#c9742a", 0.8), x, y)).join(""),

  // Dark cake, mint-green icing, cream and leaves.
  mintcake: put(
    stand(51) + tier(32, 27, 22, 7, 20, "#5b2f1e") + band(32, 38, 22, 7, "#a8e0bd", 4) + icing(32, 26, 22.500, 7.500, "#8fd6ab", [9, 16, 8, 14, 9, 17, 8]) + ne(22, 24, 6, 1.600, "#fff", 0.6) +
    swirl(18, 21, 0.500) + swirl(46, 21, 0.500) + swirl(32, 24, 0.550) + sprig(32, 19, 1),
    0.0, -1.9, 1.000),

  // Coffee-coloured buttercream, a slice taken out, walnuts round the top.
  walnutcake: put(
    stand(53) + tier(32, 25, 25, 9, 20, "#b9824e", "#d3a26c") + p("M22 33.500V54l10-8.500 21 5V30.500L32 25z", "#b9c6da") + p("M32 25L22 33.500V54l10-8.500z", "#e9ba66") + p("M32 25l21 5.500V50l-21-4.500z", "#f7d68e") + l("M33.500 35.500l18 4.300M30.500 36.500l-7 6", "#a56a38", 4) + l("M32 25l21 5.500M32 25l-10 8.500", "#d3a26c", 3.400) + l("M32 23l22.500 6M32 23l-11 9.500", INK, 1.400) +
    [[13, 23, -10], [24, 15.500, 5], [40, 15.500, -5], [51, 22, 10]].map(([x, y, a]) => put(walnut, x, y, 0.92, a)).join(""),
    0.0, -4.8, 1.000),

  // Two storeys of meringue, mango and pineapple with a leafy crown.
  tropicalpavlova: put(
    dish("#3f9a93", "#dff3ef", 53, 31, 8.500) + put(nest, 32, 54, 1.050) + put(mango, 14, 37, 0.8, -50) + put(mango, 50, 37, 0.8, 60) + put(ring, 26, 38, 1) + put(ring, 41, 39, 0.9) + put(nest, 32, 33, 0.680) +
    [[-50, 0.9], [50, 0.9], [-24, 1.050], [24, 1.050], [0, 1.150]].map(([a, k]) => put(leafP, 32, 18, k, a)).join("") + put(mango, 22, 20, 0.7, -35) + put(mango, 42, 20, 0.7, 35) + put(ring, 32, 21, 0.95),
    1.2, 3.2, 0.963),

  // Straight tumbler, crunchy top and bottom.
  berrygranola: put(
    p("M12 20h40l-4 38c0 4-32 4-32 0z", "#e4f3f5") + q("M14 24h36l-1 9H15z", "#fffaf0") + q("M15 33h34l-1 8H16z", "#e23b48") + q("M16 41h32l-.7 6H16.700z", "#fffaf0") + q("M16.700 47h30.600l-1 10c0 3-28.600 3-28.600 0z", "#c98a3c") + dots([[21, 51], [27, 55], [33, 50], [39, 54], [44, 51], [24, 48.500]], 1.800, "#f3cd84") + dots([[30, 53], [42, 57], [19, 56]], 1.600, "#7a4a1c") + dots([[20, 37], [27, 36], [34, 38], [41, 36], [46, 38]], 1.100, "#ffd98a") + q("M16 25h4l3 31h-3.500z", "#fff", 0.6) +
    p("M9 21c-2-5 3-8 7-7 2-5 9-6 12-3 4-4 12-2 14 2 5-1 14 2 12 8-3 5-42 5-45 0z", "#d29746") + dots([[15, 19], [23, 15], [31, 19], [40, 17], [48, 20], [35, 13]], 1.900, "#f7d795") + dots([[19, 21], [28, 13], [44, 21]], 1.600, "#7a4a1c") + swirl(32, 13, 0.700) + put(berry, 20, 11, 0.95, -20) + put(berry, 44, 11, 0.95, 20) + put(berry, 32, 6, 0.8),
    0.7, 1.8, 0.994),

  // Syrupy diamonds standing in ice cream.
  baklavasundae: put(
    [[14, -18], [50, 18]].map(([x, a]) => put(p("M0-17l11 14L0 11l-11-14z", "#e0a040") + l("M-7-4L0 5 7-4M-5-8L0-1 5-8", "#9a5a1c", 1.800) + ne(0, -9, 3, 2.200, "#7fae4b"), x, 17, 1, a)).join("") +
    scoop(22, 32, 11.500, "#fff3cd") + scoop(43, 32, 11.500, "#fff3cd") + scoop(32, 21, 13, "#fff8df") + p("M23 12c2-9 17-9 19 0 1 4-1 6-3 4s-3 0-3 4-4 5-4 0 0-4-2-4-1 3-4 3-4-3-3-7z", "#f3a41c") + ne(29, 9, 3.500, 1.500, "#fff", 0.7) + l("M10 33c6-5 10 2 16-3M40 31c4 3 8-3 14 1", "#e8961a", 3) +
    p("M8 32h48c-1 11-8 17-17 18v5h8c2 4-32 4-30 0h8v-5C16 49 9 43 8 32z", "#5b8fc0") + l("M12 38c10 4 30 4 40 0", "#f7d36a", 2.600) + q("M13 41c2 3 5 6 9 7-6 0-9-3-11-7z", "#fff", 0.6),
    0.0, 2.6, 1.000),

  // Brownies stacked up, ice cream melting on top, caramel over everything.
  browniestack:
    dish("#e8b7a0", "#fdf1ea", 53, 30, 9) + put(brownie(23, 11), 30, 44) + put(brownie(20, 11), 34, 32) + put(walnut, 16, 32, 0.7, -20) + put(walnut, 52, 43, 0.7, 20) + dots([[14, 49], [24, 51], [36, 48], [24, 38], [40, 36]], 1.800, "#d9a566") + scoop(33, 25, 15, "#fff8df") +
    p("M23 11c2-10 19-10 21 0 1 5 0 7-2 6s-2-3-4-3-1 9-4 9-1-7-4-7-1 4-3 4-4-3-4-9z", "#d07a1e") + ne(30, 7.500, 4, 1.600, "#fff", 0.6) + l("M22 39c1 5-1 7 0 11M44 38c0 4 1 6 0 9", "#d9861f", 3.400),

  // A cone of little buns in spun caramel.
  croquembouche: put(
    dish("#d9b45a", "#fff6dc", 55, 29, 7.500) + [[51, [11, 21.500, 32, 42.500, 53]], [41, [16.500, 27, 37.500, 47.500]], [31, [21.500, 32, 42.500]], [21, [27, 37]], [11, [32]]].map(([y, xs]) => (xs as number[]).map(x => put(bun, x, y as number, 0.740)).join("")).join("") +
    p("M24.500 10c0-9 15-9 15 0 1 4 1 7-1 7s-1-4-2.500-4-1 12-3.500 12-1-9-2.500-9-1 5-3 5-1-6-2-6-2-2-.5-5z", "#c96a14") + l("M21 24c1 3 0 5 1 8M42 25c0 3 1 4 0 7M32 32c1 3-1 5 0 8M16 36c0 2 1 4 0 6M48 36c0 2-1 4 0 6", "#c96a14", 2.600) + q("M28 9c1-3 4-4 6-3-2 1-3 3-3 5-1 2-3 0-3-2z", "#fff", 0.65) +
    [[11, 45], [32, 46], [53, 45]].map(([x, y]) => q(`M${x - 5} ${y}c1-3 9-3 10 0 0 3-2 1-3 4s-2 1-3-1-4 0-4-3z`, "#c96f16")).join("") + sprig(32, 5.500, 0.350),
    0.4, 0.7, 0.987),

  // Crisp sheets, piped custard, strawberries.
  millefeuille: put(
    dish("#b9c9d6", "#fff", 53, 31, 8.500) + [51, 37, 23].map((y, i) => (i < 2 ? [11, 20, 29, 38, 47].map(x => c(x + 1.500, y - 6, 5.200, "#ffdf7a") + ne(x, y - 8, 1.500, 1.100, "#fff", 0.8)).join("") : "") + r(5, y - 1, 54, 6, 2, "#d9913c") + l(`M8 ${y + 2}h48`, "#8f5120", 1.300)).join("") +
    r(5, 18, 54, 6, 2.500, "#fffaf0") + l("M13 19l3 4M22 19l3 4M31 19l3 4M40 19l3 4M49 19l3 4", "#6b3420", 2) + put(berry, 17, 10, 1, -12) + put(berry, 32, 9, 1.080) + put(berry, 47, 10, 1, 12),
    0.6, 1.7, 0.981),

  // Three curtains of chocolate with things to dip round the foot.
  fountain: put(
    p("M21 57h22l4 5H17z", "#8fa1ab") + p("M3 46h58c-2 9-10 13-18 13H21C13 59 5 55 3 46z", "#a9bac4") + q("M8 50c2 4 6 6 11 7-6 0-10-3-11-7z", "#fff", 0.8) + e(32, 46, 29, 8, "#e3ebef") + ne(32, 46.500, 24.500, 5.500, "#5a2a1a") + r(28.500, 6, 7, 40, 1, "#e3ebef") +
    icing(32, 31, 18, 4.500, "#7a3d25", [9, 7, 10, 7, 10, 7, 9]) + e(32, 31, 18, 4.500, "#95533a") + icing(32, 18.500, 12.500, 3.600, "#7a3d25", [8, 6, 9, 6, 8]) + e(32, 18.500, 12.500, 3.600, "#95533a") + icing(32, 7, 7.500, 2.800, "#7a3d25", [7, 5, 7]) + p("M24.500 7c0-7 15-7 15 0 0 4-15 4-15 0z", "#95533a") + l("M27.500 5c1-2 3-3 5-3", "#e3b89a", 1.800) + ne(23, 30.500, 5, 1.300, "#e3b89a", 0.8) + ne(26, 18, 3.500, 1, "#e3b89a", 0.8) +
    l("M17 41v4M23 41v5M41 41v5M47 41v4", "#7a3d25", 2.400) + put(churro(27), 8, 46, 0.95, -10) + put(berry, 56, 38, 1, 14) + put(berry, 9, 53, 1.050, -14) + swirl(54, 52, 0.620) + bananaSlice(21, 57),
    1.2, 1.3, 0.955),

  // Churros fanned out of a bright bowl of ice cream.
  churrosundae: put(
    put(churro(32), 18, 32, 1.100, -32) + put(churro(34), 26, 28, 1.100, -10) + put(churro(34), 39, 28, 1.100, 12) + put(churro(32), 47, 32, 1.100, 34) + scoop(20, 34, 11, "#fff3cd") + scoop(44, 34, 11, "#fff3cd") + scoop(32, 27, 12.500, "#fff8df") +
    p("M20 24c1-11 23-11 24 0 0 4-1 6-3 5s-2-4-4-3-1 7-4 7-2-6-4-6-1 4-4 4-2-3-4-2-5-1-5-5z", "#5a2a1a") + l("M12 31c3-5 8 2 12-2M40 31c4 3 8-4 13-1", "#d8861e", 3) + p("M6 34h52c0 14-8 24-16 24H22C14 58 6 48 6 34z", "#e2574d") + l("M10 41l5 5 6-5 5 5 6-5 6 5 5-5 6 5 5-5", "#ffe0a0", 2.400),
    3.8, 11.1, 0.855),

  // A slice, all yellow under toasted peaks.
  lemonmeringue: put(
    dish("#7fb2b5", "#eef8f7", 53, 31, 8.500) + p("M59 36v15L8 57l-1-17z", "#ffdc34") + p("M7 49l52-7v9L9 58c-2-2-2-6-2-9z", "#dc9a45") + p("M59 36L7 41c-4-4-3-9 1-11-2-6 3-10 7-9-1-6 5-10 9-7 1-6 8-8 11-12 3 4 3 7 1 10 5 0 7 4 6 8 5-1 8 3 7 7 5-1 9 3 10 9z", "#fffaf0") +
    q("M35 2c3 4 3 7 1 10-3 1-6 0-7-3 2-2 4-4 6-7zM15 21c1-5 5-9 9-7-1 4-5 7-9 7zM8 30c-1-5 2-9 7-9 0 4-3 8-7 9zM36 12c5 0 7 4 6 8-4 0-6-4-6-8zM42 20c5-1 8 3 7 7-4 0-7-3-7-7z", "#dd9a45", 0.8) + l("M15 33c4 2 7 1 9-2M29 29c4 2 7 1 9-2M41 34c3 1 5 0 7-2M27 19c2 2 4 1 6 0", "#dcc9a8", 1.800) + lemonSlice(50, 53, 0.75),
    0.6, 0.7, 0.981),

  // Brown banana cake under thick white icing, a pineapple flower on top.
  hummingbird: put(
    stand(52) + tier(32, 29, 23, 7, 19, "#c07a38") + band(32, 39.500, 23, 7, "#fffaf0", 4.500) + dots([[14, 45], [22, 49], [33, 50], [44, 48], [50, 43]], 1.300, "#7a4218") + [[-62, 0.8], [-34, 1], [34, 1], [62, 0.8], [0, 1.1]].map(([a, k]) => put(leafP, 32, 14, k, a)).join("") + icing(32, 28, 24, 8, "#fffaf0", [8, 11, 8, 12, 8, 10]) +
    c(32, 21, 12, "#ffd83f") + l("M32 11.500v4M32 26.500v4M22.500 21h4M37.500 21h4M25.300 14.300l2.800 2.800M35.900 24.900l2.800 2.800M38.700 14.300l-2.800 2.800M28.100 24.900l-2.800 2.800", "#d99a1c", 1.700) + c(32, 21, 4, "#fffaf0") + bananaSlice(14, 27) + bananaSlice(50, 27) + bananaSlice(23, 33) + bananaSlice(41, 33),
    4.0, 5.7, 0.876),

  // Deep orange filling, pastry leaves, cream in the middle.
  pumpkinpie:
    p("M4 36l7 18c4 6 38 6 42 0l7-18z", "#9fb0b8") + p("M3 34c-2-4 2-6 3-9 0-4 5-4 7-7 2-3 6-2 9-4s7 0 10-1 7-1 10 1 7 1 9 4 7 3 7 7c1 3 5 5 3 9 1 4-3 5-4 8-1 4-5 3-7 6-3 3-6 1-9 3-3 1-6-1-9 0s-6 1-9-1c-3 0-6 0-8-3-3-2-6-2-7-5-2-3-6-4-5-8z", "#e2a24c") + e(32, 32, 22.500, 13.500, "#e8751a") + ne(26, 26, 10, 3.500, "#fff", 0.25) +
    [[14, 32, -70], [50, 32, 70], [22, 42, -140], [42, 42, 140]].map(([x, y, a]) => put(p("M0 5C-6 2-6-5 0-9 6-5 6 2 0 5z", "#f0bd6c") + l("M0 2v-7", "#a8661f", 1.300), x, y, 0.85, a)).join("") + swirl(32, 28, 0.850) + dots([[29, 27], [35, 30], [32, 22]], 1, "#a8541a"),

  // Honey layers tied in gold, chocolates on top, a gold heart.
  goldcake: put(
    stand(53) + tier(32, 27, 22, 7, 22, "#fffaf0") + band(32, 49, 22, 7, "#d9822a", 4.500) + l("M11 42.500c3 8.500 39 8.500 42 0", INK, 6.600) + l("M11.500 42.500c3 8.500 38 8.500 41 0", "#ffc42e", 4.200) + icing(32, 26, 22.500, 7.500, "#e8962c", [5, 9, 5, 9, 5, 8]) + ne(32, 25.500, 17, 4.500, "#ffd37a") +
    p("M32 49c-5-9-16-8-15-1s10 6 15 1c5 5 14 6 15-1s-10-8-15 1z", "#ffc42e") + l("M22 47c2-1 4 0 6 1M42 47c-2-1-4 0-6 1", "#b9801c", 1.500) + c(32, 49, 3, "#ffe07a") + l("M32 24V12", "#b9801c", 2.600) + p("M32 16C20 9 22 0 28.500 0c2 0 3 2 3.500 3 .5-1 1.500-3 3.500-3C42 0 44 9 32 16z", "#ffc42e") + q("M26 3c1-1 2-1.500 3-1-2 1-2 3-2 4-1 0-2-2-1-3z", "#fff", 0.7) + put(bonbon("#5a2a1a", "#f3d9b0"), 17, 24, 1.150) + put(bonbon("#8a4a2e", "#f3e3c8"), 47, 24, 1.150) + put(bonbon("#5a2a1a", "#ffc93d"), 32, 28, 1.150),
    2.4, 1.5, 0.925),

  // Low, sharp-cut, many thin layers, mirror-dark on top.
  opera: put(
    dish("#e3c98a", "#fff8e6", 52, 31, 9) + [47, 40.500, 34, 27.500].map(y => nr(4, y - 3, 56, 7, 0, "#e2b06c") + nr(4, y, 56, 2.600, 0, "#4a2115") + nr(4, y - 3, 56, 1.400, 0, "#fff0cf")).join("") + p("M4 24h56v28H4z", "none") + p("M2 23c0-4 2-6 5-6h50c3 0 5 2 5 6 0 4-1 5-2.500 5S57 26 55 26H8c-2 0-2 3-3.500 3S2 27 2 23z", "#3f1c14") + l("M8 20.500h26", "#b98a72", 2.200) + p("M43 21l4-3 5 1 3 3-4 2.500-4-1-3 1z", "#ffcf3d") +
    swirl(18, 11, 0.660) + swirl(35, 11, 0.660) + [18, 35].map(x => put(p("M-6 0c0-5 12-5 12 0s-12 5-12 0z", "#7a4427") + l("M-5 0c3-2 6 2 10 0", "#3d1f12", 1.500), x, 3, 0.75, -20)).join(""),
    0.6, 2.0, 0.981),

  // Three white tiers, pink ribbons, strawberries on each step.
  weddingcake: put(
    stand(53) + tier(32, 42, 25, 6, 10, "#fffaf0") + band(32, 51, 25, 6, "#f39ab0", 3.600) + tier(32, 29, 18, 5, 13, "#fffaf0") + band(32, 41, 18, 5, "#f39ab0", 3.600) + tier(32, 17, 11, 3.500, 11, "#fffaf0") + band(32, 27, 11, 3.500, "#f39ab0", 3) +
    p("M32 15C20 8 23-1 29 1c2 0 3 2 3 3 0-1 1-3 3-3 6-2 9 7-3 14z", "#e5405a") + put(berry, 46, 28, 0.85, 14) + put(berry, 11, 41, 0.85, -14) + put(berry, 21, 44, 0.85, 0) + l("M20 34q3 4 6 0t6 0 6 0", "#d8c39c", 1.600) + l("M30 49q4 4 8 0t8 0 7-2", "#d8c39c", 1.600),
    0.7, 0.9, 0.977),

  // A bit of everything on a paddle.
  dessertboard: put(
    p("M2 50l6-9h48l6 9v7c0 4-60 4-60 0z", "#c98a48") + p("M2 50l6-9h48l6 9z", "#e6b676") + l("M12 46h16M40 45h12", "#b9783c", 1.500) +
    p("M3 26h36l-5 14H8z", "#b9c6ca") + e(21, 25, 19, 9, "#dd9440") + ne(21, 24.500, 14.500, 6, "#b51f34") + l("M9 22l20 9M16 18l19 9M33 22l-20 9M26 18L7 27", INK, 4.600) + l("M9 22l20 9M16 18l19 9M33 22l-20 9M26 18L7 27", "#eab05a", 2.600) + put(brownie(12, 10), 16, 44) + put(brownie(11, 10), 34, 45) + put(walnut, 18, 40, 0.62) + put(walnut, 35, 41, 0.62) +
    scoop(49, 24, 11, "#fff3cd") + p("M36 25h26c0 11-5 16-10 17v5h5c1 3-17 3-16 0h5v-5c-5-1-10-6-10-17z", "#6fb0c0") + q("M40 29c1 5 3 8 6 10-1-3-2-6-2-10z", "#fff", 0.6) + put(cherry, 49, 12, 0.95),
    0.2, 2.8, 0.994),

  // Coconut-white cake, mango fan and half a coconut on top.
  tropicalgateau: put(
    stand(52) + tier(32, 29, 23, 7, 19, "#fffdf6") + band(32, 39, 23, 7, "#ffb02a", 4) + [[12, 34, 20], [18, 37, -30], [26, 38, 10], [36, 39, 60], [45, 37, -10], [51, 34, 40], [14, 47, -20], [22, 51, 30], [32, 52, 0], [42, 51, -40], [50, 47, 20]].map(([x, y, a]) => put(l("M-1.800 0h3.600", "#cdbd9f", 1.800), x, y, 1, a)).join("") +
    [-62, -36, -10].map(a => put(mango, 25 + a * 0.12, 21, 1, a)).join("") + put(c(0, 0, 11, "#6b3f24") + ne(0, 0, 8.400, 8.400, "#fffdf6") + ne(1, 1, 5, 5, "#d5ddd8"), 43, 19) + put(leafP, 33, 28, 0.7, 100) + put(leafP, 32, 28, 0.7, -100),
    0.0, -4.5, 1.000),

  // The rosy teapot with a muffin and a tart on a silver tray.
  hightea: put(
    p("M44 22c16-5 18 14 0 15", "none", 'stroke-width="5"') + l("M44 22c16-5 18 14 0 15", "#f3c9c4", 2.400) + p("M16 24C8 23 8 14 3 11c7-3 13 1 16 7z", "#f3c9c4") + p("M12 30C12 17 20 10 31 10s19 7 19 20-8 16-19 16-19-3-19-16z", "#f3c9c4") + e(31, 11, 9, 3, "#e9a9a3") + c(31, 5.500, 3.200, "#d2504a") + q("M17 28c1-6 4-10 9-12-3 4-4 8-5 14z", "#fff", 0.7) + dots([[34, 22], [30.500, 26], [37.500, 26]], 2.800, "#d2504a") + ne(34, 25, 1.700, 1.700, "#fbcf3e") +
    e(32, 53, 31, 8, "#c3cfd6") + ne(32, 52, 26, 5.500, "#eef3f6") + p("M8 44h20l-3 13H11z", "#7fb2b5") + l("M14 46l1 10M21.500 46l-1 10", "#4f8f95", 1.600) + p("M6 44c-3-6 1-9 4-10 3-6 14-6 16 0 4 1 7 5 4 10-2 3-22 3-24 0z", "#d9964c") + dots([[12, 39], [18, 35], [24, 40]], 1.700, "#7a4a1c") +
    p("M33 48l4 9c2 3 18 3 20 0l4-9z", "#c9822f") + e(47, 47, 14, 6, "#e8ab54") + put(berry, 40, 43, 0.75, -12) + put(berry, 54, 43, 0.75, 12) + put(berry, 47, 42, 0.85),
    0.6, 0.9, 0.981),

  // Croissant, latte and jam on a wooden tray.
  breakfasttray: put(
    l("M5 44c-6-1-6 9 0 9M59 44c6-1 6 9 0 9", INK, 3.400) + p("M4 45l6-9h44l6 9v8c0 4-56 4-56 0z", "#2f7f86") + p("M4 45l6-9h44l6 9c0 5-56 5-56 0z", "#7cc0c0") + ne(32, 43.500, 22, 4, "#fffaf0") +
    p("M41 6h20l-3 32c-1 3-13 3-14 0z", "#eaf5f6") + q("M43 12h16l-2 26c-2 2-10 2-12 0z", "#b9763f") + q("M43 12h16l-.7 8H43.600z", "#fffaf0") + q("M44.500 14h3l1.500 23h-2.500z", "#fff", 0.5) +
    p("M14 12h22v16c0 3-22 3-22 0z", "#c9283b") + r(12.500, 3, 25, 9, 2.500, "#fbf3e2") + l("M18 3.500v8M25 3.500v8M32 3.500v8", "#d2504a", 2.200) + put(berry, 25, 19, 0.6) + at(croissantBody, 0, 15, 0.720, -6),
    1.6, 4.0, 0.949),
} as Record<string, S>;
