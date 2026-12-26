// The customers: sixteen different people, drawn on a 100 × 105 canvas and painted by tools/render-art.mjs.
// Outlined shapes (INK) receive light and shadow there; everything else is laid on as is.

const INK = "#4a2c22";
type S = string;

const p = (d: S, f: S, x = ""): S => `<path d="${d}" fill="${f}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" ${x}/>`;
const q = (d: S, f: S, o = 1): S => `<path d="${d}" fill="${f}" opacity="${o}"/>`;
const l = (d: S, c: S, w: number, o = 1): S => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
const e = (x: number, y: number, rx: number, ry: number, f: S): S => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" stroke="${INK}" stroke-width="2.2"/>`;
/** Flat ellipse. The .99 keeps the painter from giving it a gradient. */
const n = (x: number, y: number, rx: number, ry: number, f: S, o = 0.99): S => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" opacity="${o}"/>`;
/** The same thing on both sides of the face. */
const both = (s: S): S => s + `<g transform="translate(100 0) scale(-1 1)">${s}</g>`;

interface Tone { base: S; shade: S; blush: S; lip: S }
const SKIN: Record<string, Tone> = {
  fair: { base: "#fbd9be", shade: "#c9805c", blush: "#f0806e", lip: "#c9544f" },
  light: { base: "#f2c19a", shade: "#b8703f", blush: "#e5745a", lip: "#b84a42" },
  olive: { base: "#dfa674", shade: "#9c5f30", blush: "#d0603f", lip: "#a8443a" },
  tan: { base: "#c68a58", shade: "#80481f", blush: "#b84e30", lip: "#93382f" },
  brown: { base: "#95603c", shade: "#552d15", blush: "#a03f28", lip: "#7a2e2a" },
  deep: { base: "#6f4229", shade: "#3a1c0e", blush: "#8c3526", lip: "#6a2626" },
};

type Hair = "wavy" | "fringe" | "afro" | "crop" | "quiff" | "bun" | "straight" | "bald" | "cap" | "topknot" | "hijab" | "ponytail" | "curls" | "pixie" | "beanie" | "swept";
type Wear = "shirt" | "jumper" | "blazer" | "dress" | "scarf" | "hoodie" | "polo";
interface Person {
  skin: keyof typeof SKIN;
  hair: Hair;
  tone: S;
  /** Hair showing under a hat, and beards. */
  under?: S;
  wear: Wear;
  colour: S;
  second: S;
  eyes: S;
  jaw?: "oval" | "square" | "round";
  mouth?: "grin" | "smile";
  lashes?: boolean;
  lip?: S;
  older?: boolean;
  freckles?: boolean;
  glasses?: S;
  square?: boolean;
  beard?: "full" | "short" | "moustache";
  earrings?: "hoop" | "stud";
  tilt?: number;
}

const FOLK: Person[] = [
  { skin: "fair", hair: "fringe", tone: "#b8481f", wear: "jumper", colour: "#2f8488", second: "#f4ead9", eyes: "#4f8a4a", lashes: true, freckles: true, mouth: "grin", tilt: -3 },
  { skin: "brown", hair: "afro", tone: "#38221b", wear: "dress", colour: "#f5b52e", second: "#fff2c8", eyes: "#4a2a14", lashes: true, earrings: "hoop", mouth: "grin", lip: "#b8323c", tilt: 3 },
  { skin: "light", hair: "crop", tone: "#53321f", wear: "shirt", colour: "#5b8fc4", second: "#ffffff", eyes: "#5a3a1c", jaw: "square", glasses: "#33302f", square: true },
  { skin: "light", hair: "bun", tone: "#b9b6b8", wear: "scarf", colour: "#8a5a96", second: "#f0a9b8", eyes: "#4a7fa0", glasses: "#a8453f", older: true, earrings: "stud", mouth: "smile", lashes: true, tilt: -2 },
  { skin: "olive", hair: "hijab", tone: "#3f9aa0", wear: "dress", colour: "#33527a", second: "#ffffff", eyes: "#4a2a14", lashes: true, mouth: "grin", tilt: 3 },
  { skin: "deep", hair: "crop", tone: "#241713", wear: "blazer", colour: "#c23f3a", second: "#fff6e6", eyes: "#3a1e10", jaw: "square", beard: "short", mouth: "grin" },
  { skin: "fair", hair: "bald", tone: "#c9b8a2", wear: "polo", colour: "#6f9a3f", second: "#f4ead9", eyes: "#4a7fa0", jaw: "round", beard: "moustache", older: true, tilt: 2 },
  { skin: "tan", hair: "wavy", tone: "#3a211a", wear: "blazer", colour: "#e8862f", second: "#fff6e6", eyes: "#5a3215", lashes: true, mouth: "smile", lip: "#b03a44", tilt: -3 },
  { skin: "brown", hair: "bald", tone: "#2e1d18", wear: "jumper", colour: "#f0e2c6", second: "#c98548", eyes: "#3a1e10", glasses: "#2c2a2a", beard: "short", mouth: "smile" },
  { skin: "fair", hair: "straight", tone: "#eebf55", wear: "dress", colour: "#d5463f", second: "#ffd9d0", eyes: "#3f86b0", lashes: true, earrings: "stud", mouth: "grin", tilt: 3 },
  { skin: "olive", hair: "cap", tone: "#d5463f", under: "#38221b", wear: "hoodie", colour: "#5a9ea3", second: "#eaf3f2", eyes: "#4a2a14", beard: "full", mouth: "grin", tilt: -3 },
  { skin: "deep", hair: "topknot", tone: "#241713", wear: "jumper", colour: "#7fc0b8", second: "#fff6e6", eyes: "#3a1e10", lashes: true, earrings: "hoop", mouth: "grin", lip: "#a8324a" },
  { skin: "light", hair: "curls", tone: "#d8d5d4", wear: "shirt", colour: "#5377b5", second: "#ffffff", eyes: "#5a7a4a", jaw: "round", glasses: "#6b4a8a", older: true, earrings: "stud", mouth: "grin", lashes: true, tilt: 2 },
  { skin: "tan", hair: "beanie", tone: "#6f9a3f", under: "#2e1d18", wear: "hoodie", colour: "#f0b53a", second: "#fff6e6", eyes: "#4a2a14", beard: "moustache", mouth: "smile", tilt: -2 },
  { skin: "olive", hair: "ponytail", tone: "#4a2a1c", wear: "polo", colour: "#ec7f97", second: "#ffffff", eyes: "#5a3a1c", lashes: true, glasses: "#3a3634", mouth: "grin", tilt: 3 },
  { skin: "fair", hair: "quiff", tone: "#c8692a", wear: "shirt", colour: "#a8733f", second: "#f6e6cc", eyes: "#4f8a4a", jaw: "square", beard: "full", under: "#b85c22", freckles: true, mouth: "grin" },
];
export const PEOPLE_COUNT = FOLK.length;

/** A lighter or darker version of a colour. */
const shift = (hex: S, k: number): S =>
  "#" + [1, 3, 5].map(i => {
    const v = parseInt(hex.slice(i, i + 2), 16);
    return Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)).toString(16).padStart(2, "0");
  }).join("");

const curl = (x: number, y: number, r: number, f: S): S => e(x, y, r, r, f) + l(`M${x - r * 0.45} ${y - r * 0.1}a${r * 0.5} ${r * 0.5} 0 0 1 ${r * 0.8} ${-r * 0.3}`, shift(f, 0.35), 1.3, 0.6);

/** Hair behind the head and in front of it. */
function hair(who: Person): [back: S, front: S] {
  const f = who.tone;
  const lit = shift(f, 0.38);
  const dark = shift(f, -0.38);
  const strands = (d: S, light: S): S => l(d, dark, 1.1, 0.55) + l(light, lit, 1.6, 0.6);
  switch (who.hair) {
    case "wavy":
      return [
        p("M24 40C16 8 84 8 77 40c1 12 12 16 9 30-1 8 3 12-2 18-6 6-14 3-16-3H33c-3 7-12 9-17 3-5-7 0-11-2-19-2-13 9-17 10-29z", f) + strands("M21 60c-3 8 1 14-1 22M80 58c4 9 0 15 2 24M27 66c-2 7 1 12 0 18", "M18 64c-2 6 1 11 0 16M83 66c1 5-1 9 0 14"),
        p("M25 50C21 26 32 13 49 13c19-1 29 13 26 37-3-9-8-17-19-22-9 7-24 8-31 22z", f) + strands("M54 27C44 33 34 36 28 44M58 27c8 4 13 10 16 18M50 16c-9 2-17 8-20 18", "M56 18c8 2 13 8 15 16M44 19c-6 3-10 8-12 14"),
      ];
    case "fringe":
      return [
        p("M24 42C17 6 83 6 76 42c2 14 4 24 0 32-4 5-11 3-12-4H36c-1 7-8 9-12 4-4-8-2-18 0-32z", f) + strands("M25 52c-1 8-1 14 1 20M75 52c1 8 1 14-1 20", "M22 56c0 6 0 10 1 14"),
        p("M26 48C20 10 80 10 74 48c-2-3-3-7-3-11-7 3-11 1-14-1-4 3-9 3-13 0-4 3-10 3-15 1 0 4-1 8-3 11z", f) + strands("M44 36c-2-7-1-13 3-19M57 36c1-7 0-13-3-19M33 36c-1-6 1-11 5-16M67 36c1-6-1-11-4-15", "M37 20c8-4 18-4 26 0M35 25c4-2 7-3 10-3"),
      ];
    case "afro": {
      const ring = Array.from({ length: 17 }, (_, i) => {
        const a = Math.PI * (0.86 + (i / 16) * 1.28);
        return curl(50 + Math.cos(a) * 29, 40 + Math.sin(a) * 28, 9.5, f);
      }).join("");
      return [
        `<ellipse cx="50" cy="38" rx="31" ry="30" fill="${dark}"/>` + ring,
        [[30, 30], [35, 23], [43, 19.5], [51, 18.5], [59, 20], [66, 24], [70, 31]].map(([x, y]) => curl(x, y, 6.6, f)).join(""),
      ];
    }
    case "crop":
      return ["", q("M27.5 50c-1-8 0-15 3-20l3 9-2 11zM72.500 50c1-8 0-15-3-20l-3 9 2 11z", f, 0.75) + p("M28 40C25 18 35 11 50 11s26 7 22 29c-2-4-3-8-5-11-10-4-24-4-34 0-2 3-3 7-5 11z", f) + strands("M38 27c0-5 2-9 5-13M50 26c0-5 1-9 3-13M61 27c1-5 0-9-1-12M44 26c0-5 1-8 4-12", "M36 18c8-5 20-6 28-1")];
    case "quiff":
      return ["", q("M27.500 50c-1-8 0-15 3-20l3 8-2 12zM72.500 50c1-8 0-15-3-20l-3 8 2 12z", f, 0.8) + p("M28 42c-4-12-2-22 6-26C38 5 64 1 72 11c8 7 3 21 0 31-1-6-3-11-6-14-9 2-21 1-29-5-5 5-8 11-9 19z", f) + strands("M37 23c4-7 12-12 22-13M44 26c6-7 14-11 23-11M55 28c5-5 10-8 16-8", "M40 14c8-6 18-8 26-3M34 24c1-3 2-5 4-7")];
    case "swept":
      return ["", p("M27 44C23 18 34 11 50 11s28 7 23 33c-3-8-8-14-14-17-10 4-24 5-32 17z", f)];
    case "bun":
      return [
        e(50, 8.500, 11, 9.500, f) + strands("M42 9c4-5 12-5 16 0M44 13c4-4 9-4 12 0", "M44 5c3-2 7-2 10-1"),
        p("M27 48C22 8 78 8 73 48c-2-11-10-22-23-22S29 37 27 48z", f) + strands("M50 26c-1-5-1-8 0-11M40 28c0-5 2-9 6-13M60 28c0-5-2-9-6-13M32 34c1-7 5-13 11-17M68 34c-1-7-5-13-11-17", "M35 26c3-5 7-8 11-9M62 21c3 2 5 5 6 8"),
      ];
    case "topknot": {
      const rows = l("M50 26V14M41 27c0-5 2-9 5-13M59 27c0-5-2-9-5-13M33 32c1-6 5-12 10-16M67 32c-1-6-5-12-10-16", shift(f, 0.3), 1.4, 0.75);
      return [
        p("M36 14C28 2 40-6 50-2c10-4 22 4 14 16-6 6-22 6-28 0z", f) + l("M40 10c0-7 5-10 10-10M50 14c-2-6 1-10 6-12M60 12c2-5 1-8-1-10", shift(f, 0.3), 1.6, 0.7),
        p("M28 44C23 9 77 9 72 44c-2-10-9-19-22-19s-20 9-22 19z", f) + rows + p("M39 15c6 4 16 4 22 0v5c-6 4-16 4-22 0z", "#e0a83a"),
      ];
    }
    case "straight":
      return [
        p("M23 42C16 4 84 4 77 42c1 18 5 34 7 50-6 5-14 4-19 1V60H35v33c-5 3-13 4-19-1 2-16 6-32 7-50z", f) + strands("M25 58c-2 12-3 22-4 32M75 58c2 12 3 22 4 32M30 64v26M70 64v26", "M21 66c-1 8-2 14-2 20M81 66c1 8 1 14 2 20"),
        p("M25 54C20 16 40 9 50 16c10-7 30 0 25 38-2-13-13-19-25-33-12 14-23 20-25 33z", f) + strands("M46 22C36 30 29 36 27 46M54 22c10 8 17 14 19 24M44 17c-8 4-14 11-16 20M56 17c8 4 14 11 16 20", "M40 18c-5 3-9 7-11 13M62 19c4 3 7 7 9 12"),
      ];
    case "ponytail":
      return [
        p("M62 14c22-8 34 14 27 34-3 9-1 14-7 22-1-9-7-12-7-22 0-9-4-13-9-17z", f) + strands("M70 18c11 3 15 14 11 26-2 7 0 11-1 16M68 22c8 5 10 12 9 22", "M76 18c8 4 11 13 8 22"),
        p("M27 48C21 8 77 6 73 46c-3-9-8-15-15-19-9 6-25 6-31 21z", f) + strands("M56 26c-9 5-19 7-26 15M50 21c-8 2-14 7-17 14", "M56 21c-8 0-14 3-18 8") + p("M66 14c4 1 7 4 8 8l-4 2c-1-3-4-6-7-7z", "#d5463f"),
      ];
    case "pixie":
      return ["", p("M26 46C20 16 40 7 54 10c18-2 25 16 20 36-2-6-4-10-5-14-9 1-21-2-27-8-4 8-11 10-13 12-1 4-2 7-3 10z", f)];
    case "curls": {
      const ring = Array.from({ length: 13 }, (_, i) => {
        const a = Math.PI * (0.9 + (i / 12) * 1.2);
        return curl(50 + Math.cos(a) * 25, 38 + Math.sin(a) * 24, 7.8, f);
      }).join("");
      return [`<ellipse cx="50" cy="36" rx="26" ry="25" fill="${dark}"/>` + ring, [[31, 29], [38, 23], [46, 20.500], [54, 20.500], [62, 23], [69, 29]].map(([x, y]) => curl(x, y, 6, f)).join("")];
    }
    case "bald":
      return ["", both(q("M27.500 52c-4-6-4-15 0-22 2 6 3 12 3 18z", f, 0.9)) + n(43, 29.500, 9, 3.600, "#ffffff", 0.28) + n(40, 28.500, 4, 1.500, "#ffffff", 0.45)];
    case "cap":
      return ["", both(q("M28 50c-2-6-2-12 0-17l4 2-1 13z", who.under!)) + p("M27 31C24 5 76 5 73 31c-14-5-32-5-46 0z", f) + l("M50 11v14M38 14c-3 4-4 9-4 13M62 14c3 4 4 9 4 13", dark, 1.200, 0.6) + e(50, 10.500, 2.600, 1.800, f) + p("M42 19c0-6 16-6 16 0s-16 6-16 0z", "#fff6e6") + q("M50 22c-4-3-4-4 0-6 4 2 4 3 0 6z", f) + p("M25 32c12-9 40-9 52-1 6 2 10 5 11 8-20-6-42-6-60-3-3 0-4-2-3-4z", shift(f, -0.12))];
    case "beanie":
      return ["", both(q("M28 50c-2-6-2-11 0-15l4 2-1 12z", who.under!)) + p("M27 30C22-1 78-1 73 30z", f) + l("M36 26c0-8 2-14 6-19M45 25c0-8 1-15 3-20M55 25c0-8-1-15-3-20M64 26c0-8-2-14-6-19", dark, 1.500, 0.45) + p("M25 27c14-6 36-6 50 0 2 3 2 7 0 10-14-6-36-6-50 0-2-3-2-7 0-10z", shift(f, 0.14)) + l("M32 26v8M39 24.500v8M46 24v8M54 24v8M61 24.500v8M68 26v8", dark, 1.400, 0.4)];
    case "hijab":
      return [
        p("M20 46C12 2 88 2 80 46c1 16 6 26 12 38H8c6-12 11-22 12-38z", shift(f, -0.12)),
        p("M23 46C18 5 82 5 77 46c0 22-11 35-27 35S23 68 23 46zM30.500 46C31 62 40 72.500 50 72.500S69 62 69.500 46C69 24 31 24 30.500 46z", f, 'fill-rule="evenodd"') + strands("M28 28c5-9 13-13 22-13M25 44c0 14 6 26 16 32", "M34 18c9-6 22-6 30-1") + p("M27 70c12 14 34 16 48 0 8 8 13 20 14 36H11c1-16 7-28 16-36z", f) + strands("M30 76c12 10 26 12 40 2M24 84c14 10 32 14 52 2M20 94c10 6 22 9 36 8", "M34 77c10 7 22 8 32 2"),
      ];
  }
}

const BODY = "M5 108C6 90 16 84 36 79c8 8 20 8 28 0 20 5 30 11 31 29z";
function clothes(who: Person, s: Tone): S {
  const f = who.colour;
  const dark = shift(f, -0.35);
  const folds = l("M17 106c0-7 2-12 5-16M83 106c0-7-2-12-5-16", dark, 1.500, 0.5);
  switch (who.wear) {
    case "shirt":
      return p(BODY, f) + folds + q("M42 80l8 12 8-12-3 14h-10z", s.base) + p("M36 77l-5 7 9 12 10-9z", shift(f, 0.18)) + p("M64 77l5 7-9 12-10-9z", shift(f, 0.18)) + l("M50 90v18", dark, 1.200, 0.7) + n(50, 98, 1.500, 1.500, who.second);
    case "jumper":
      return p(BODY, f) + folds + l("M26 92l4 5 4-5 4 5 4-5 4 5 4-5 4 5 4-5 4 5 4-5 4 5 4-5", who.second, 1.900, 0.85) + p("M34 78c9 11 23 11 32 0l3 5c-10 13-28 13-38 0z", shift(f, 0.16)) + l("M38 85l-1 3M44 88l-.5 3.500M50 89v3.500M56 88l.5 3.500M62 85l1 3", dark, 1.200, 0.55);
    case "blazer":
      return p(BODY, who.second) + p("M5 108C6 90 16 84 35 79l13 29z", f) + p("M95 108c-1-18-11-24-30-29l-13 29z", f) + p("M35 78l-8 9 7 4-3 4 17 13z", shift(f, 0.14)) + p("M65 78l8 9-7 4 3 4-17 13z", shift(f, 0.14));
    case "dress":
      return p(BODY, f) + folds + q("M36 79c2 12 8 20 14 22 6-2 12-10 14-22-8 7-20 7-28 0z", s.base) + q("M38 82c8 6 16 6 24 0l1-2c-8 6-18 6-26 0z", s.shade, 0.4) + l("M38 81c3 8 7 12 12 13 5-1 9-5 12-13", "#f0c04a", 1.300) + n(50, 95, 2.200, 2.600, who.second);
    case "scarf":
      return p(BODY, f) + folds + p("M31 76c10 10 28 10 38 0 5 5 5 11 1 15-12 8-28 8-40 0-4-4-4-10 1-15z", who.second) + p("M56 88l12-2 4 22H58z", who.second) + l("M35 82c10 7 20 7 30 0M34 88c9 5 18 6 26 4M61 94l8-1M62 100l9-1", shift(who.second, -0.3), 1.300, 0.6);
    case "hoodie":
      return p("M22 88c-2-14 14-20 28-20s30 6 28 20c-14 10-42 10-56 0z", shift(f, -0.14)) + p(BODY, f) + folds + q("M41 80c2 6 5 8 9 9 4-1 7-3 9-9-5 3-13 3-18 0z", s.base) + p("M33 77c4 9 9 13 17 15l-3 6c-10-2-18-8-21-17z", shift(f, 0.14)) + p("M67 77c-4 9-9 13-17 15l3 6c10-2 18-8 21-17z", shift(f, 0.14)) + l("M44 96v10M56 96v10", who.second, 2);
    case "polo":
      return p(BODY, f) + folds + q("M41 80l9 14 9-14c-5 4-13 4-18 0z", s.base) + p("M35 77l-4 8 12 8 7-7z", who.second) + p("M65 77l4 8-12 8-7-7z", who.second) + l("M50 94v14", dark, 1.200, 0.6) + n(50, 100, 1.300, 1.300, who.second);
  }
}

const JAW = {
  oval: "M28 42C27 17 73 17 72 42c0 15-5 24-13 30-5 4-13 4-18 0-8-6-13-15-13-30z",
  square: "M28 42C27 17 73 17 72 42c0 13-2 22-8 28-7 7-21 7-28 0-6-6-8-15-8-28z",
  round: "M27 44C26 17 74 17 73 44c0 15-7 25-15 29-5 2-11 2-16 0-8-4-15-14-15-29z",
};

function face(who: Person, s: Tone): S {
  const brow = shift(who.hair === "hijab" ? "#4a2a1c" : who.under ?? (who.hair === "bald" ? (who.older ? "#a89880" : who.tone) : who.tone), -0.25);
  const beard = who.under ?? (who.hair === "bald" && who.older ? "#cfc6b8" : who.tone);
  const line = shift(s.shade, -0.45);
  let out = "";
  // Soft shading: brow bone, side of the nose, under the lip.
  out += both(n(40, 45, 7.500, 6, s.shade, 0.13)) + both(n(36, 57, 6.200, 4.200, s.blush, 0.2) + n(36, 57, 3.800, 2.600, s.blush, 0.22));
  if (who.older) out += both(l("M31.500 50c-1.500 1-2 2-2.500 3.500M32 52.500c-1 1-1.500 2-1.500 3M36.500 53c2.500 1.300 5 1.300 7 .3M41 58.500c-1.800 2-2.500 4-2.600 6", s.shade, 1, 0.55)) + l("M42 32c5-1.500 11-1.500 16 0", s.shade, 1, 0.4);
  if (who.freckles) out += both([[33, 54], [36, 56], [39, 54.500], [35, 59], [39, 58], [43, 55.500]].map(([x, y]) => n(x, y, 0.75, 0.7, s.shade, 0.6)).join(""));

  // Beard first, so the mouth sits on it.
  if (who.beard === "full")
    out += p("M27.500 46c2 7 3 11 6 12 4-3 10-4 16.500-3 6.500-1 12.500 0 16.500 3 3-1 4-5 6-12 2 20-6 37-22.500 37S25.500 66 27.500 46z", beard) + l("M34 66c2 5 5 9 9 11M66 66c-2 5-5 9-9 11M45 73c1 3 2 5 3 6M55 73c-1 3-2 5-3 6M39 63c0 4 1 7 3 9M61 63c0 4-1 7-3 9", shift(beard, 0.35), 1.200, 0.5);
  if (who.beard === "short")
    out += q("M27.800 48c2 7 4 10 7 9.500 4-2 9-2.500 15.200-2 6.200-.5 11.200 0 15.200 2 3 .5 5-2.500 7-9.500 1 13-3 20-8 24.500-7 6-21 6-28.400 0-5-4.500-9-11.500-8-24.500z", beard, 0.82);

  // Mouth.
  const lip = who.lip ?? s.lip;
  if (who.mouth === "grin")
    out += q("M40.500 60.500c6 2.200 13 2.200 19 0-1.500 6-5 8.800-9.500 8.800s-8-2.800-9.500-8.800z", "#7c2428") + q("M42 61.300c5.300 1.600 10.700 1.600 16 0-.4 1.700-1 2.800-1.700 3.500-4 1-8.600 1-12.600 0-.7-.7-1.300-1.800-1.700-3.500z", "#fffaf2") + q("M46 67.900c2.500-1.600 5.500-1.600 8 0-2.500 1.700-5.500 1.700-8 0z", "#e07a78") + l("M40.300 60.300c6 2.300 13.400 2.300 19.400 0", lip, 1.700) + l("M43.300 67c3.500 3.600 9.900 3.600 13.400 0", lip, 1.600, 0.8);
  else out += q("M42 61.500c2.500-1 5.500-2.300 8-1.300 2.500-1 5.500.3 8 1.300-3 4.500-13 4.500-16 0z", lip, 0.9) + l("M40.500 61c5 2.700 14 2.700 19 0", shift(lip, -0.45), 1.300) + l("M47 63.800c2 .5 4 .5 6 0", "#ffffff", 1, 0.45);
  if (who.beard === "full" || who.beard === "moustache") out += p("M50 56.500c-5-1.800-9.500 0-13 5 4.500 1.500 9.500.7 13-2 3.500 2.700 8.500 3.500 13 2-3.500-5-8-6.800-13-5z", beard);

  // Nose.
  out += q("M50 44c1.500 4 4.500 7 3.800 10-1 2.300-5 2.500-7 1.300 2.500-.5 3.200-5 3.200-11.300z", s.shade, 0.3) + l("M46 54.500c.7 1.800 2.500 1.300 4 1.900 1.500-.6 3.300-.1 4-1.900", line, 1.200, 0.65) + n(49, 51.500, 1.500, 2.400, "#ffffff", 0.35);

  // Eyes.
  const lid = shift(line, -0.4);
  const eye = (x: number, m: number) =>
    n(x, 46.300, 5.300, 3.900, "#ffffff") + q(`M${x - 5.400} 46a5.400 3.700 0 0 1 10.800 0c-2-1.500-8.800-1.500-10.800 0z`, "#8a7a9a", 0.3) + n(x, 46.300, 3.900, 3.800, shift(who.eyes, -0.35)) + n(x, 47, 3, 2.700, shift(who.eyes, 0.15)) + n(x, 46.400, 2.100, 2.200, "#1c100c") + n(x - 1.300, 44.700, 1.300, 1.300, "#ffffff") + n(x + 1.300, 47.900, 0.6, 0.6, "#ffffff", 0.85) +
    l(`M${x - 5.900} 45.800c2-4.400 9.800-4.400 11.800 0`, lid, who.lashes ? 2.100 : 1.800) + l(`M${x - 4} 50c2.500 1.300 5.500 1.300 8 0`, line, 0.8, 0.5) +
    (who.lashes ? l(`M${x + 5.600 * m} 45.200l${2 * m} -1.600`, lid, 1.300) : "");
  out += eye(40, -1) + eye(60, 1);
  out += both(q(who.lashes ? "M32.800 39c3-4 8-4.600 12.500-2.600-4.500-.3-8.500.4-12.500 2.600z" : "M32.300 39.500c2.500-4.700 8.500-5.500 13.200-2.500l-.4 2.300c-4.500-1.500-8.500-1.500-12.800.2z", brow));

  if (who.glasses) {
    const lens = who.square ? (x: number) => `M${x - 8} 40h16c1 0 1.500.8 1.400 2l-1 7.500c-.4 2.700-2 4-4.500 4h-7.800c-2.500 0-4.100-1.300-4.500-4l-1-7.500c-.1-1.200.4-2 1.400-2z` : (x: number) => `M${x - 8.300} 46.500a8.300 8.300 0 1 0 16.600 0a8.300 8.300 0 1 0-16.600 0z`;
    out += q(lens(40) + lens(60), "#dff3fa", 0.2) + l(lens(40) + lens(60) + "M48.500 45.500c1-1 2-1 3 0M31 45l-4-1M69 45l4-1", who.glasses, 2) + l("M35.500 43l3-1.500M55.500 43l3-1.500", "#ffffff", 1.300, 0.8);
  }
  return out;
}

export function person(i: number): S {
  const who = FOLK[i % FOLK.length];
  const s = SKIN[who.skin];
  const [back, front] = hair(who);
  const covered = who.hair === "hijab";
  let ears = covered ? "" : both(e(27, 48, 4, 6, s.base) + l("M25.500 45.500c2-.5 3 1.500 1.500 3.500", s.shade, 1.200, 0.7));
  if (who.earrings === "hoop") ears += both(l("M26 54.500a4.300 4.300 0 1 0 .1 0", "#eab52f", 1.900));
  if (who.earrings === "stud") ears += both(n(26.500, 54.500, 1.800, 1.800, "#fff3d8") + n(26, 54, 0.7, 0.7, "#ffffff"));
  const neck = p("M41 64v15c3 7 15 7 18 0V64z", s.base) + q("M41.500 69c5 7 12 7 17 0v5c-5 6-12 6-17 0z", s.shade, 0.4);
  const head = p(JAW[who.jaw ?? "oval"], s.base) + n(44, 28, 9, 5, "#ffffff", 0.16);
  const turn = `<g transform="rotate(${who.tilt ?? 0} 50 76)">`;
  // The scarf-wrapped head covers the shoulders; everyone else's clothes go over their neck and under their chin.
  return `<svg viewBox="2 0 60 64" xmlns="http://www.w3.org/2000/svg"><g transform="translate(1.5 3.5) scale(.61)">${turn}${back}</g>${neck}${clothes(who, s)}${turn}${ears}${head}${face(who, s)}${front}</g></g></svg>`;
}
