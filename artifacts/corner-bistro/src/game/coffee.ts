// The coffee menu: every mix of size, milk, syrup and ice.
//
// The coffee machine makes espresso, decaf and XL from different steps of the coffee line. Milk, syrup
// and ice then go in on the prep station, in any order. Used for the recipes and for the drawings.

export type Size = "single" | "xl" | "decaf";
export type Syrup = "vanilla" | "caramel" | "hazelnut" | "peppermint" | "maple" | "pumpkin spice" | "gingerbread";
export const SYRUPS: Syrup[] = ["vanilla", "caramel", "hazelnut", "peppermint", "maple", "pumpkin spice", "gingerbread"];
/** These only come as lattes. */
const LATTE_ONLY = ["maple", "pumpkin spice", "gingerbread"];

export interface Coffee {
  id: string;
  name: string;
  size: Size;
  milk: boolean;
  syrup?: Syrup;
  ice: boolean;
  /** Level at which it goes on the menu. */
  level: number;
}

/** Levels for each size, hot then iced. The black one and the latte arrive together. */
const LEVELS: Record<string, Record<Size, [hot: number, iced: number]>> = {
  "": { single: [1, 8], decaf: [4, 9], xl: [6, 13] },
  vanilla: { single: [8, 9], decaf: [10, 14], xl: [11, 18] },
  caramel: { single: [11, 12], decaf: [13, 16], xl: [15, 19] },
  hazelnut: { single: [15, 16], decaf: [17, 22], xl: [20, 24] },
  peppermint: { single: [21, 22], decaf: [23, 26], xl: [25, 28] },
  maple: { single: [27, 29], decaf: [31, 33], xl: [30, 34] },
  "pumpkin spice": { single: [35, 36], decaf: [38, 40], xl: [37, 41] },
  gingerbread: { single: [42, 43], decaf: [45, 48], xl: [44, 47] },
};
/** The ones that were on the menu first keep their short names. */
const SHORT: Record<string, string> = { "single": "espresso", "single-ice": "icedcoffee", "single-latte": "latte", "single-latte-ice": "icedlatte", "xl": "xlcoffee", "decaf": "decaf", "single-latte-pumpkin": "pumpkinlatte" };

export const coffeeId = (size: Size, milk: boolean, syrup: Syrup | undefined, ice: boolean): string => {
  const id = [size, milk && "latte", syrup?.split(" ")[0], ice && "ice"].filter(Boolean).join("-");
  return SHORT[id] ?? id;
};

const capital = (s: string) => s[0].toUpperCase() + s.slice(1);
export const COFFEES: Coffee[] = [];
for (const syrup of [undefined, ...SYRUPS])
  for (const size of ["single", "decaf", "xl"] as Size[])
    for (const ice of [false, true])
      for (const milk of [false, true]) {
        if (syrup && LATTE_ONLY.includes(syrup) && !milk) continue;
        const plain = size === "single" && !milk && !syrup && !ice;
        const words = [size === "xl" && "XL", ice && "iced", size === "decaf" && "decaf", syrup, milk ? "latte" : "coffee"].filter(Boolean).join(" ");
        COFFEES.push({ id: coffeeId(size, milk, syrup, ice), name: plain ? "Espresso" : capital(words), size, milk, syrup, ice, level: LEVELS[syrup ?? ""][size][ice ? 1 : 0] + (size === "xl" && milk && !syrup && !ice ? 1 : 0) });
      }
