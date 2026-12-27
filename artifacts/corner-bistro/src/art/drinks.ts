import { INK, p, q, l, e, c, ne, r, nr, at, dots, scoop, swirl } from "./kit.ts";
import type { S } from "./kit.ts";
import { COFFEES } from "../game/coffee.ts";
import type { Coffee, Size, Syrup } from "../game/coffee.ts";

// The coffee menu, the syrup bar, its bottles and its ice.
//
// How to read a coffee at a glance:
//   cup     blue cup and saucer = single, green mug = decaf, tall paper cup with a plum sleeve = XL
//   top     black = no milk, a pale foam dome = milk
//   glass   clear with ice cubes and a straw = iced, opaque with steam = hot
//   mark    flower = vanilla, amber drips = caramel, nut = hazelnut, striped sweet = peppermint,
//           red leaf = maple, pumpkin = pumpkin spice, biscuit man = gingerbread
const put = (s: S, x: number, y: number, k = 1, a = 0): S => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})">${s}</g>`;
/** Holds every picture at the same scale, so an XL really is bigger than a single. */
const FULL = `<path d="M2 1h60v62H2z" fill="none"/>`;

const BLUE = "#5f94c9";
const GREEN = "#63a83f";
const PLUM = "#8a4a78";
const PINK = "#f3b9b8";
const RED = "#d2504a";
const BLACK = "#3d1c0e";
const MILKY = "#d9a066";
const FOAM = "#fff3dc";
const CHOC = "#6b3720";
const AMBER = "#f5a11a";

// -- the syrup marks, drawn around 0,0 and about 24 across -------------------
const flower: S = [0, 72, 144, 216, 288].map(a => put(p("M0 1C-8.500-2-8.500-13 0-14 8.500-13 8.500-2 0 1z", "#fffad6") + q("M0 0C-5-3-4-8 0-9.500 4-8 5-3 0 0z", "#ffd84a"), 0, 0, 1, a)).join("") + c(0, 0, 3.600, "#ee8f1c");
/** Runs down from a rim 44 wide whose ends are at -22,0 and 22,0. */
const drips: S = p("M-22 0C-18 6-8 7 0 7S18 6 22 0c1 6 0 12-3 12s-2-3-4-2c-2 1 0 11-4 11s-3-8-5-8-1 16-5 16-3-14-5-14-1 7-5 7-1-7-4-8-1 4-3 4c-4 0-6-10-6-18z", AMBER) + l("M-18 7v5M-9 11v6M1 11v12M11 11v5", "#ffe39a", 2);
const hazelnut: S = ne(0, 0, 14.500, 15, "#fff1d2", 0.900) + p("M0-13c3 3 12 5 12 14 0 8-6 12-12 12S-12 9-12 1c0-9 9-11 12-14z", "#b3652b") + p("M-11.500 4c5-4 18-4 23 0-1 6-6 9-11.500 9S-10.500 10-11.500 4z", "#f6d9a4") + l("M-6-3c1-3 3-4 5-6", "#e9ac72", 2.400);
const mintLeaf = (x: number, y: number, a: number): S => put(p("M0 0C-6-4-6-12 0-16 6-12 6-4 0 0z", "#3fb27f"), x, y, 1, a);
const candy: S = mintLeaf(-7, -5, -50) + mintLeaf(7, -5, 50) + c(0, 1, 11.500, "#fff") + [0, 90, 180, 270].map(a => put(q("M0 0C1-5 0-8-3-10.400A10.600 10.600 0 0 1 6-8.700C6-5 4-2 0 0z", "#e0293a"), 0, 1, 1, a)).join("");
const mapleLeaf: S = p("M0-14l4 6 4-2-1 7 6-3 1 5-6 6 1 3-7-1-1 7h-2l-1-7-7 1 1-3-6-6 1-5 6 3-1-7 4 2z", "#d9482b") + l("M0-6V5M-6-1L0 4l6-5", "#ffb27a", 1.700);
const pumpkin: S = p("M-2-9c-1-3-2-4-4-5l4-3c3 2 4 5 4 8z", "#5e8f3a") + e(-9, 2, 7, 10, "#ef8420") + e(9, 2, 7, 10, "#ef8420") + e(0, 2, 7.500, 11, "#ff9a2e");
const gingerman: S = p("M0-14c5 0 7 4 6 8l-1 2h7c3 0 4 5 0 6l-5 1 4 7c1 4-4 6-6 3L0 7l-5 6c-2 3-7 1-6-3l4-7-5-1c-4-1-3-6 0-6h7l-1-2c-1-4 1-8 6-8z", "#c07a3a") + dots([[-2.500, -9], [2.500, -9]], 1.300, "#fff") + l("M-3-5.500q3 2.500 6 0M0-1v1M0 3v1M-9-1.500h1M8-1.500h1", "#fff", 1.800);
const MARK: Record<Syrup, S> = { vanilla: flower, caramel: drips, hazelnut, peppermint: candy, maple: mapleLeaf, "pumpkin spice": pumpkin, gingerbread: gingerman };

// -- cups, glasses and what goes in them -------------------------------------------
const wisps = (x: number, y: number, k = 1): S => put(l("M-9 10q-4-4 0-8M0 9q-4-4 0-8M9 10q-4-4 0-8", "#b79f90", 2.400, 0.800), x, y, k);
const cube = (x: number, y: number, s: number, a: number): S => put(r(-s / 2, -s / 2, s, s, 2.200, "#d3f0fa") + nr(-s / 2 + 2, -s / 2 + 2, s * 0.400, s * 0.300, 1, "#fff"), x, y, 1, a);
const straw = (x: number, y: number, f: S, x2 = x + 12, y2 = 3): S => l(`M${x} ${y}L${x2} ${y2}`, INK, 5.800) + l(`M${x} ${y}L${x2} ${y2}`, f, 3.800);
/** Milk foam heaped over a rim: middle x, rim y, half width. */
const foam = (x: number, y: number, W: number, h = 9): S =>
  p(`M${x - W} ${y}c0-${h * 0.900} ${W * 0.450}-${h} ${W} -${h}s${W} ${h * 0.100} ${W} ${h}c-3 7-${W * 2 - 3} 7-${W * 2} 0z`, FOAM);
const heart = (x: number, y: number, f = "#cf8f55"): S => put(q("M0 5C-9 1-10-3-6-4.500-3-5.500-1-4 0-2.500 1-4 3-5.500 6-4.500 10-3 9 1 0 5z", f), x, y);

/** Everything about a cup that depends on its size: rim, how wide, and where the mark goes. */
interface Cup { x: number; rim: number; W: number; my: number; mk: number; colour: S }
const HOT: Record<Size, Cup> = {
  single: { x: 28, rim: 26, W: 22, my: 44, mk: 0.950, colour: BLUE },
  decaf: { x: 27, rim: 24, W: 21, my: 45, mk: 1.050, colour: GREEN },
  xl: { x: 32, rim: 16, W: 26, my: 40, mk: 1.120, colour: PLUM },
};
const COLD: Record<Size, Cup> = {
  single: { x: 28, rim: 28, W: 21, my: 46.500, mk: 0.900, colour: BLUE },
  decaf: { x: 25, rim: 26, W: 21, my: 46, mk: 0.900, colour: GREEN },
  xl: { x: 32, rim: 14, W: 27, my: 41.500, mk: 1.050, colour: PLUM },
};

/** Opaque cup, empty but for `liquid` seen from above. */
const hotCup = (size: Size, liquid: S, colour = HOT[size].colour): S => {
  const { x, rim, W } = HOT[size];
  const top = e(x, rim, W, 7, "#fff") + ne(x, rim + 0.600, W - 3, 4.800, liquid);
  if (size === "xl") return p("M6 16h52l-9 43.500c-1 4.500-33 4.500-34 0z", "#fffaf0") + p("M8 27c10 4 38 4 48 0l-5.500 26c-7 4-30 4-37 0z", colour) + top;
  if (size === "decaf") return l("M46 32c17-4 17 20 0 18", INK, 7.600) + l("M46 32c17-4 17 20 0 18", colour, 4.600) + p("M6 24h42v28c0 7-4 10-10 10H16C10 62 6 59 6 52z", colour) + q("M10 33h4v20c-3-1-4-3-4-6z", "#fff", 0.350) + top;
  return e(28, 56, 26, 6, "#dfe9ec") + l("M47 33c14-4 14 14-2 14", INK, 7) + l("M47 33c14-4 14 14-2 14", colour, 4) + p("M6 26h44c0 19-7 32-15 32H21C13 58 6 45 6 26z", colour) + q("M10 35c1 9 4 15 8 18-6-2-9-9-10-17z", "#fff", 0.350) + top;
};
/** Clear glass with a coloured foot, ice cubes and a straw. `body` is drawn inside it, `upper` floats on top. */
const coldCup = (size: Size, liquid: S, upper = "", colour = COLD[size].colour): S => {
  const { x, rim, W } = COLD[size];
  const xl = size === "xl", foot = xl ? 10 : 4, b = 61;
  const side = (dx: number, y: number): S => `${(x + dx * (W - ((y - rim) / (b - rim)) * foot)).toFixed(1)} ${y}`;
  const band = (y1: number, y2: number, f: S, o = 1): S => q(`M${side(-0.950, y1)}L${side(0.950, y1)}L${side(0.950, y2)}L${side(-0.950, y2)}z`, f, o);
  const edge = `M${side(-1, rim)}L${side(1, rim)}L${side(1, b)}L${side(-1, b)}z`;
  const handle = size === "decaf" ? l("M46 29c16-3 15 21-1 19", INK, 6.600) + l("M46 29c16-3 15 21-1 19", colour, 4) : "";
  const cubes = xl ? cube(17, 11, 13, -12) + cube(32, 10, 13, 14) + cube(49, 21, 11, -18) + cube(20, 25, 11, 20) + cube(35, 24, 11, 6)
    : cube(x - 12, rim, 12, -14) + cube(x + 2, rim - 2, 13, 12) + cube(x + 14, rim + 2, 9, -16);
  return handle + straw(x + (xl ? 10 : 8), 40, colour, x + 20, xl ? 3 : 7) + p(edge, "#eaf5f6") + band(rim + 3, 57, liquid) + (upper && band(rim + 3, rim + (xl ? 15 : 10), upper)) + cubes
    + q(`M${side(-0.850, rim + 6)}h3.500L${side(-0.620, 52)}h-3z`, "#fff", 0.550)
    + p(`M${side(-1, 55)}L${side(1, 55)}L${side(1, b)}L${side(-1, b)}z`, colour) + l(edge, "#6f9aa8", 1.800)
    + (xl ? l("M5 14H59", INK, 6) + l("M5 14H59", colour, 3.800) : "");
};
const mark = (cup: Cup, s?: Syrup): S => !s ? "" : s === "caramel" ? put(drips, cup.x, cup.rim, 1).replace("scale(1)", `scale(${cup.W / 22} ${cup.W > 24 ? 1.200 : 1})`) : put(MARK[s], cup.x, cup.my, cup.mk);

const leafMark = (x: number, y: number, k: number): S => put(p("M-10 8C-12-6-2-11 11-10 12 3 4 13-10 8z", "#d9f0a8") + l("M-12 11C-6 4 0-1 6-5", "#3f7a33", 2.200), x, y, k);

/** One of the sixty mixes. */
const coffee = ({ size, milk, syrup, ice }: Coffee): S => {
  const cup = (ice ? COLD : HOT)[size];
  const own = !syrup && size === "decaf" ? leafMark(cup.x, cup.my, 0.900) : "";
  if (ice) return FULL + coldCup(size, milk ? MILKY : BLACK, milk ? FOAM : "") + mark(cup, syrup) + own;
  return FULL + wisps(cup.x, size === "xl" ? 0 : 3, size === "xl" ? 0.750 : 1) + hotCup(size, milk ? MILKY : BLACK) + mark(cup, syrup)
    + (milk ? foam(cup.x, cup.rim, cup.W - 1.500) + heart(cup.x, cup.rim - 2.500) : "") + own;
};
const mixes = Object.fromEntries(COFFEES.map(x => [x.id, coffee(x)]));

// -- parts for the other drinks -----------------------------------------------------
const cocoa = (x: number, y: number): S => dots([[x - 11, y], [x - 5, y - 4], [x + 2, y - 1], [x + 8, y - 4], [x + 13, y + 1], [x - 2, y + 3]], 1.700, "#7b4427");
const cream = (x: number, y: number, k: number, sauce = ""): S => put(swirl(0, 0, 1) + (sauce && l("M-10 5c6 5 14-3 21 1M-6-3c5 3 9-2 13 0", sauce, 2.600)), x, y, k);
const mallows: S = r(17, 17, 11, 8, 2.600, "#fff") + r(30, 19, 11, 8, 2.600, "#ffd9e0") + r(24, 12, 10, 8, 2.600, "#fff");
const chocPiece: S = p("M-9-11H9V11H-9z", "#74402a") + l("M0-10V10M-8 0H8", "#4a2314", 2) + l("M-6-8h3M3-8h3M-6 3h3M3 3h3", "#b57a55", 1.800);
const orange: S = c(0, 0, 12, "#f5861c") + ne(0, 0, 9.600, 9.600, "#fff0cf") + ne(0, 0, 8.200, 8.200, "#fba63a") + l("M0-8V8M-7-4L7 4M-7 4L7-4", "#fff0cf", 1.700);
const bean2: S = e(0, 0, 6.600, 9, "#c98546") + l("M1-7C-4-2 4 2-1 7", "#5b2f16", 2.200);
const twoBeans = (x: number, y: number, k = 1): S => put(bean2, x - 7.500, y + 1, k, 24) + put(bean2, x + 7, y - 1, k, 24);

// Hot latte in the blue cup with one extra thing on the front.
const latteWith = (thing: S, top = heart(28, 23.500)): S => FULL + wisps(28, 3) + hotCup("single", MILKY) + foam(28, 26, 20.500) + top + thing;
const chocCup = (top: S, thing = ""): S => FULL + hotCup("single", CHOC, RED) + top + thing;
// Tea: a pale pink teacup with a gold line and a tag on a string.
const teaCup = (thing = ""): S =>
  FULL + wisps(28, 3) + e(28, 57, 26, 5.500, "#ffe3dc") + l("M47 31c15-5 14 15-3 14", INK, 6.400) + l("M47 31c15-5 14 15-3 14", PINK, 3.600)
  + p("M4 26h48c-1 17-9 31-18 31H22C13 57 5 43 4 26z", "#ffe3dc") + e(28, 26, 24, 7.500, "#fff") + ne(28, 26.600, 20.500, 5.200, "#e5b98c") + ne(24, 25.500, 9, 1.800, "#f6d9b5") + thing;
const tag = (x: number, y: number): S => l(`M${x} ${y - 14}V${y}`, "#8d7a6d", 1.800) + r(x - 5.500, y, 11, 12, 2, "#6fae4b");
// Mocha: a tall glass, dark at the foot, whipped cream and chocolate on top.
const mochaGlass = (thing = "", iced = false): S =>
  FULL + (iced ? straw(43, 28, RED, 54) : "") + p("M9 28h46l-5 34H14z", "#eaf5f6") + q("M11.500 30h41l-1.200 9H12.800z", "#c98f5c") + q("M12.800 39h38.400l-3 20.500H15.800z", "#5a2a16")
  + (iced ? cube(21, 41, 12, -12) + cube(41, 41, 12, 14) + cube(31, 51, 11, 6) : "") + q("M14 32h4l2.500 25h-3.500z", "#fff", 0.450) + l("M9 28h46l-5 34H14z", "#6f9aa8", 1.800)
  + cream(32, 21.500, 1.250, "#5a2a16") + thing;
// Frappé: blended ice in a clear cup under a dome full of cream.
const frappe = (f: S, thing: S, sauce = ""): S =>
  FULL + straw(36, 20, "#3d8fb0", 48) + p("M12 29h40l-5 32H17z", "#eaf5f6") + q("M13.500 31h37l-4.400 27.500H17.900z", f)
  + dots([[19, 36], [46, 37], [22, 55], [43, 54], [27, 35], [38, 34]], 1.900, "#fff8ea") + l("M12 29h40l-5 32H17z", "#6f9aa8", 1.800)
  + cream(32, 20, 1.120, sauce) + q("M12 28C12 1 52 1 52 28z", "#d5f0f6", 0.350) + l("M12 28C12 1 52 1 52 28z", "#6f9aa8", 2) + l("M17 22c1-5 4-8 7-10", "#fff", 2.600, 0.900) + r(9, 26.500, 46, 5, 2.400, "#dff3f8") + thing;
// Affogato: two scoops in a footed glass, espresso poured over from a little cup.
const affogato = (f: S, f2: S): S =>
  FULL + put(scoop(18, 37, 13, f) + scoop(43, 37, 13, f) + scoop(30, 27, 15, f2)
  + p("M20 18c3-7 19-8 21-1 2 4 0 6-2 6s-2-2-3-2-1 6-4 6-2-6-4-6-2 3-4 3-5-1-4-6z", "#4a2210")
  + l("M43 10c-6 0-10 2-11 6", INK, 5.200) + l("M43 10c-6 0-10 2-11 6", "#4a2210", 3) + put(p("M-10-7H10C10 3 6 8 2 8h-4C-6 8-10 3-10-7z", BLUE) + ne(0, -7, 8, 2, BLACK), 51, 9, 0.950, -50), 2.500, 5.500, 0.900)
  + p("M5 36h50c-1 9-9 15-19 15v5h8v5H16v-5h8v-5C14 51 6 45 5 36z", "#cfe7ea") + q("M8 38h44c-2 6-9 9.500-16 10H24c-7-.5-14-4-16-10z", f, 0.900) + q("M13 43c8 2 26 2 34 0-3 3-7 4.700-11 5H24c-4-.3-8-2-11-5z", "#4a2210") + q("M10 39.500c1 2 2 3.500 4 5-3-1-4.500-2.500-4-5z", "#fff", 0.800);

const ginger: S = p("M-17 6c-3-6 2-11 7-9-2-6 1-11 5-10 4 0 5 4 4 8 3-2 6-2 8-1 0-5 3-9 7-7 4 1 4 6 1 10 3 5 0 11-6 11-4 0-6-2-8-3-4 6-15 7-18 1z", "#d99a4e") + l("M-9 0c2 1 3 3 3 5M-7-6c2 0 3 0 5-1M1 1c2 1 3 3 3 5M9-3c2 1 3 1 5 0", "#8f5722", 2) + e(-14, 5, 4.200, 5, "#ffe680");
const spices: S = put(r(-15, -4, 30, 8, 3, "#a8582a") + l("M-11 0H10", "#6b3214", 1.800), 0, 5, 1, -24) + put([0, 60, 120, 180, 240, 300].map(a => put(p("M0 0C-3.500-4-3-8 0-11 3-8 3.500-4 0 0z", "#8a3f1c"), 0, 0, 1, a)).join("") + c(0, 0, 2.400, "#f0b45a"), 2, -4, 0.950);
const honey: S = l("M4-4L18-20", INK, 5.600) + l("M4-4L18-20", "#d79a5a", 3.200) + put(p("M-8-11H8c4 5 4 17 0 22H-8c-4-5-4-17 0-22z", "#ffb81f") + l("M-9.500-4H9.500M-9.500 3H9.500", "#b86a10", 2.400), -2, 4, 0.950, 45) + p("M-10 12c4 0 5 3 4 6s-6 3-7 0 0-5 3-6z", "#ffb81f");
const almond: S = p("M0-13C6-7 9-2 8 4 7 10 4 12 0 12S-7 10-8 4C-9-2-6-7 0-13z", "#c5803f") + l("M0-7V7M-4-2V5M4-2V5", "#8a4f1e", 1.700);
const coconut: S = e(0, 0, 16, 13, "#8a5a38") + ne(0, -0.500, 13, 10.200, "#fffdf6") + ne(0.500, 0.500, 8, 6, "#d9e2dc");

// -- syrup bottles and ice -------------------------------------------------------------
/** Pump bottle: its syrup shows top and bottom, the mark fills the label. */
const syrupBottle = (f: S, pump: S, m: S, label = "#fffaf0"): S =>
  p("M29 12V6H15c-4 0-5 3-5 7h5c0-2 1-2 2-2h12z", pump) + r(26, 3, 13, 6, 2.600, pump) + r(29, 8, 7, 9, 1, "#dfe9ec") + r(22, 15, 21, 7, 2, pump)
  + p("M25 22h15c0 5 11 5 11 13v21c0 4-2 6-6 6H20c-4 0-6-2-6-6V35c0-8 11-8 11-13z", f) + r(14, 33, 37, 24, 1, label) + q("M19 32c1-3 5-4 8-6-1 2-2 4-2 6z", "#fff", 0.700) + m;
const syrups = [
  syrupBottle("#ffe07a", "#f2bd3a", put(flower, 32.500, 46, 1.050), "#2f6f73"),
  syrupBottle(AMBER, "#b5611f", put(drips, 32.500, 33, 0.840)),
  syrupBottle("#8a4c22", "#5b321e", put(hazelnut, 32.500, 45, 0.900)),
  syrupBottle("#7fd8b0", "#e0293a", put(candy, 32.500, 46, 0.920)),
  syrupBottle("#a8481c", "#d9482b", put(mapleLeaf, 32.500, 46, 0.800)),
  syrupBottle("#e8791e", "#5e8f3a", put(pumpkin, 32.500, 46, 0.840), "#fff3cf"),
  syrupBottle("#6b3a1c", "#f3e2c0", put(gingerman, 32.500, 45, 0.800)),
];
const bigCube: S = p("M32 6l24 11v29L32 59 8 46V17z", "#bfe6f5") + q("M9.500 18L32 7.500 54.500 18 32 28.500z", "#eefaff") + q("M33.500 31L54.500 20.500v25L33.500 56z", "#93cfe8") + l("M8.500 17.500L32 29l23.500-11.500M32 29v29", "#5f9fbd", 2)
  + q("M13 25l5 2.500v14L13 39z", "#fff", 0.850) + l("M25 34v9M42 40l6-3", "#fff", 2.600, 0.850) + l("M24 17l8-4", "#fff", 2.600);
const iceGlass: S = FULL + p("M10 16h44l-5 45H15z", "#dff3f8") + cube(22, 14, 15, -14) + cube(39, 13, 15, 12) + cube(22, 31, 15, 8) + cube(40, 31, 15, -12) + cube(25, 48, 14, -8) + cube(41, 48, 13, 10) + q("M14 20h4l4 36h-3.500z", "#fff", 0.550) + l("M10 16h44l-5 45H15z", "#5f93a5", 2);
const chip = (x: number, y: number, k: number, a: number, f = "#d3f0fa"): S => put(p("M-6 4L-3-6 5-4 7 3 0 7z", f) + l("M-2-2l3-1", "#fff", 1.800), x, y, k, a);
const crushed: S =
  [[16, 32, 0], [48, 32, 40], [24, 27, 80], [40, 27, 150], [32, 30, 20], [32, 20, 60], [24, 18, 200], [41, 18, 110], [32, 11, 10], [13, 25, 130], [52, 25, 90]].map(([x, y, a], i) => chip(x, y, 1.050, a, i % 2 ? "#eefaff" : "#bfe6f5")).join("")
  + p("M5 34h54c0 14-9 25-18 25H23C14 59 5 48 5 34z", "#3f7fb0") + l("M8 40c12 4 36 4 48 0", "#a9d6ee", 2.600) + q("M11 44c2 6 6 11 11 12-8 0-12-6-13-13z", "#fff", 0.350) + chip(12, 56, 0.700, 30) + chip(53, 54, 0.800, 100, "#eefaff");
const syrupBar: S =
  l("M5 44V10M59 44V10", INK, 4)
  + at(syrups[1], 0.500, 13, 0.480) + at(syrups[3], 19, 13, 0.480)
  + put(cube(-6, -10, 9, -14) + cube(5, -11, 9, 12) + p("M-11-8H11L8 11H-8z", "#a9c6d4") + l("M-8-2H8", "#fff", 1.800, 0.700), 50, 33, 0.780)
  + p("M3 11C5 1 59 1 61 11c0 5-6 5-8.500 1-2 5-8 5-10.500 0-2 5-8 5-10 0-2 5-8 5-10 0-2 5-8 5-10.500 0-2 4-8.500 4-8.500-1z", PLUM) + q("M14 4.500c-2 3-2 4-2.500 7.500 2 5 8 5 10.500 0 0-4 1-6 2-9zM42 3.300c1 3 0 6 0 8.700 2 5 8 5 10.500 0 0-3-1.500-5-2.500-7.500z", "#fff6e2", 0.900)
  + p("M6 45h52v14H6z", "#3b9a86") + nr(10, 49, 44, 7, 2, "#7fcdb4") + r(2.500, 41.500, 59, 5, 2, "#e8bd6c")
  + r(9, 58, 8, 4, 1, "#8a5233") + r(47, 58, 8, 4, 1, "#8a5233") + put(flower, 32, 53, 0.560);

export default {
  ...mixes,
  "g-syrup": syrupBar,
  syr1: syrups[0], syr2: syrups[1], syr3: syrups[2], syr4: syrups[3], syr5: syrups[4], syr6: syrups[5], syr7: syrups[6],
  ice1: bigCube, ice2: iceGlass, ice3: crushed,

  // Two shots: two beans on the cup.
  double: FULL + wisps(28, 5) + hotCup("single", BLACK) + ne(28, 26.600, 13, 2.800, "#b87840") + twoBeans(28, 44, 1.050),
  iceddouble: FULL + coldCup("single", BLACK) + twoBeans(28, 47),
  // Seen from above, with a fern in the foam.
  flatwhite: FULL + c(30, 33, 28, "#dfe9ec") + l("M48 20L58 10", INK, 9) + l("M48 20L58 10", BLUE, 6) + c(30, 33, 21.500, BLUE) + ne(30, 33, 18, 18, "#b9753c")
    + q("M30 50C15 44 14 27 23 20c3 2 5 2 7-1 2 3 4 3 7 1 9 7 8 24-7 30z", FOAM) + l("M30 25v22M22 27c1 4 4 6 8 7M38 27c-1 4-4 6-8 7M20 35c2 4 5 6 10 7M40 35c-2 4-5 6-10 7", "#b9753c", 2.200),

  // Milk foam with cocoa.
  decafcapp: FULL + hotCup("decaf", MILKY) + foam(27, 24, 20.500, 19) + cocoa(26, 14) + leafMark(27, 46, 0.900),
  xlcapp: FULL + hotCup("xl", MILKY) + foam(32, 18, 24, 16) + cocoa(31, 10),
  decafmocha: FULL + hotCup("decaf", CHOC) + cream(27, 19, 1.120, "#5a2a16") + put(chocPiece, 27, 46, 0.950, -10),
  xlmocha: FULL + put(hotCup("xl", CHOC) + put(chocPiece, 32, 41, 1.050, -10), 3.500, 6.500, 0.900) + cream(32.500, 19, 1.120, "#5a2a16"),

  // Tea with milk.
  milktea: teaCup(tag(18, 38)),
  vanillamilktea: teaCup(put(flower, 28, 44, 0.950)),
  caramelmilktea: teaCup(put(drips, 28, 26.500, 1.050)),
  icedmilktea: FULL + coldCup("single", "#e5b98c", "", PINK) + put(tag(0, 0), 20, 42, 1.150),

  // Chocolate, always in red.
  icedchoc: FULL + coldCup("single", "#8a4c2c", FOAM, RED) + put(chocPiece, 28, 47, 0.780, -10),
  creamchoc: chocCup(cream(28, 20, 1.150, "#5a2a16")),
  hazelchoc: chocCup(mallows, put(hazelnut, 28, 44, 0.950)),
  minthotchoc: chocCup(mallows, put(candy, 28, 44, 0.950)),

  icedmocha: mochaGlass("", true),
  hazelmocha: mochaGlass(put(hazelnut, 32, 48.500, 0.930)),
  mintmocha: mochaGlass(put(candy, 32, 48.500, 0.930)),
  orangemocha: mochaGlass(put(orange, 32, 48.500, 0.930)),

  // Black coffee in a glass with a handle under a thick white cap.
  vienna: FULL + l("M46 32c16-3 15 20-2 18", INK, 6.400) + l("M46 32c16-3 15 20-2 18", "#cfe7ea", 3.600) + p("M7 22h42l-4 34c-1 5-33 5-34 0z", "#eaf5f6") + q("M10 32h36l-3 23c-2 3-28 3-30 0z", BLACK) + q("M9 24h38l-1 10c-5 4-9-1-14 1s-9 2-13 0-6 1-9-1z", "#fffaf0")
    + q("M13 36h4l2 18h-3.500z", "#fff", 0.350) + l("M7 22h42l-4 34c-1 5-33 5-34 0z", "#6f9aa8", 1.800) + cream(28, 21, 1.220),
  caramelcream: FULL + hotCup("single", MILKY) + put(drips, 28, 26) + cream(28, 20, 1.150, AMBER),

  frappe: frappe("#c9935f", twoBeans(32, 45, 1.100)),
  vanillafrappe: frappe("#d9ac74", put(flower, 32, 46, 1.050)),
  caramelfrappe: frappe("#d9a066", put(drips, 32, 30, 0.880), AMBER),
  hazelfrappe: frappe("#c08a5a", put(hazelnut, 32, 46, 1.050)),
  mochafrappe: frappe("#7b4427", put(chocPiece, 32, 46, 0.950, -10), "#5a2a16"),
  mintfrappe: frappe("#7b4427", put(candy, 32, 46, 1.050), "#5a2a16"),

  affogato: affogato("#fff0bd", "#fff6d8"),
  chocaffogato: affogato("#8a5233", "#9c6242"),

  gingerlatte: latteWith(put(ginger, 27, 44, 0.950)),
  spicedlatte: latteWith(put(spices, 27, 44, 1), cocoa(27, 22)),
  pumpkinlatte: FULL + hotCup("single", MILKY) + cream(28, 20, 1.150, "#c9702a") + put(pumpkin, 28, 45, 1),
  honeylatte: latteWith(put(honey, 27, 43, 0.950)),
  almondlatte: latteWith(put(almond, 21, 45, 0.900, -24) + put(almond, 35, 44, 0.900, 22)),
  coconutlatte: FULL + coldCup("single", MILKY, FOAM) + put(coconut, 27, 48, 1.080),
} as Record<string, S>;
