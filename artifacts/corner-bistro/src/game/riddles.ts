// Riddle orders: a customer describes a craving and the player decides which dish fits.
//
// What is in a dish and how it is cooked is read from the recipes, so those clues are
// always exactly true. Taste, warmth and texture are in menu.ts; a dish that could go either
// way is a "maybe" there, never gets such a clue written about it, and always counts as fitting.

import { ITEMS, RECIPE_FOR } from "./content.ts";

type Fit = boolean | "maybe";
export interface Clue {
  /** Only one clue of each group per riddle. */
  group: string;
  fit: (id: string) => Fit;
  /** Different ways of saying it. */
  says: string[];
}

interface Facts { chains: Set<string>; /** Leaving out what is only there because dough or batter is. */ plain: Set<string>; ways: Set<string>; parts: Set<string> }
/** Few people would think of the milk and egg in these. */
const DOUGHS = ["dough", "pastry", "batter"];
const facts = new Map<string, Facts>();
/** Every ingredient family, cooking method and part behind a dish. */
export function factsOf(id: string): Facts {
  const known = facts.get(id);
  if (known) return known;
  const out: Facts = { chains: new Set(), plain: new Set(), ways: new Set(), parts: new Set([id]) };
  const r = RECIPE_FOR[id];
  if (!r) {
    out.chains.add(ITEMS[id].chain ?? "");
    out.plain.add(ITEMS[id].chain ?? "");
  }
  else {
    out.ways.add(r.via);
    for (const i of r.inputs) {
      const f = factsOf(i);
      f.chains.forEach(x => out.chains.add(x));
      if (!DOUGHS.includes(id)) f.plain.forEach(x => out.plain.add(x));
      f.ways.forEach(x => out.ways.add(x));
      f.parts.forEach(x => out.parts.add(x));
    }
  }
  if (DOUGHS.includes(id)) out.plain.add("flour");
  facts.set(id, out);
  return out;
}

/** The milk and egg in dough are a "maybe": few people would think of them in a pizza. The same goes for what is in a bought sauce. */
const uses = (...chains: string[]) => (id: string): Fit => chains.some(c => factsOf(id).plain.has(c)) || (chains.some(c => factsOf(id).chains.has(c)) ? "maybe" : false);
const cooked = (...ways: string[]) => (id: string) => ways.some(w => factsOf(id).ways.has(w));
const sugary = (id: string): Fit => nearly(uses("sweet", "syr"), "ketchup", "bbqsauce", "nut4", "lolly", "snowcone")(id);
/** The opposite of a clue. What is in bread or pizza dough is let pass, but anyone can see the eggs and sugar on the recipe of a cake. */
const not = (fit: (id: string) => Fit) => (id: string): Fit => {
  const f = fit(id);
  return f !== "maybe" ? !f : has("pastry", "batter")(id) ? false : f;
};
/** Olives and pickles come from the same stall as the ham, but are no meat. */
const meaty = (id: string): Fit => uses("meat", "chick")(id) || has("cured1", "cured2", "cured3", "pastrami", "prosciutto")(id);
const savoury = (id: string): Fit => feels("savoury")(id);
/** Oats come with the flour, but are not flour. */
const floury = (id: string): Fit => has("flour1", "flour2", "crumbs", "pasta", "softtortilla", "lasagnesheets", "dough", "pastry", "batter")(id);
/** Counts as fitting with one of these in it (tomato in the ketchup), though nobody would be sure: such a dish never gets the clue written about it. */
const nearly = (fit: (id: string) => Fit, ...parts: string[]) => (id: string): Fit => fit(id) || (has(...parts)(id) ? "maybe" : false);
const has = (...parts: string[]) => (id: string): Fit => parts.some(x => factsOf(id).parts.has(x));
/** Secret dishes: how they are served, taste and are eaten. The rest of the menu says so in menu.ts. */
const SECRET_FEEL: Record<string, string> = {
  bakedcod: "hot savoury", tealoaf: "hot? cold? sweet hands?", wakeup: "hot? cold? sweet hands", oniontart: "hot? cold? savoury hands? crunchy?",
  stuffedpeppers: "hot savoury", steaksandwich: "hot? cold? savoury hands", cottagepie: "hot savoury spoon?", seafoodpasta: "hot savoury spoon?",
  pumpkinloaf: "hot? cold? sweet hands?", cheesecake: "cold sweet hands? spoon?", tacos: "hot savoury hands crunchy", teasalmon: "hot? cold? savoury",
  breadpudding: "hot? cold? sweet spoon?", shakshuka: "hot savoury spoon?", crepes: "hot sweet hands?", sausagerolls: "hot? cold? savoury hands crunchy?",
  harbourstew: "hot savoury spoon", spicedtea: "drink hot sweet? savoury?", coffeeice: "cold sweet spoon", stroganoff: "hot savoury spoon?",
  jewelledrice: "hot sweet? savoury spoon? crunchy?", chilli: "hot savoury spoon", toad: "hot savoury crunchy?", paella: "hot savoury spoon?",
  jerkfish: "hot savoury", spicebuns: "hot? cold? sweet hands", enchiladas: "hot savoury hands?", teaice: "cold sweet spoon",
  trifle: "cold sweet spoon", koftas: "hot savoury hands?", samosas: "hot savoury hands crunchy", toffeepudding: "hot sweet spoon",
};
const feels = (word: string) => (id: string): Fit => {
  const words = (ITEMS[id].feel ?? SECRET_FEEL[id] ?? "").split(" ");
  return words.includes(word) || (words.includes(word + "?") ? "maybe" : false);
};
const drink = feels("drink");
const eat = (id: string): Fit => { const d = drink(id); return d === "maybe" ? d : !d; };
export const CLUES: Record<string, Clue> = {
  drink: { group: "form", fit: drink, says: ["Just something to drink.", "I'm thirsty, not hungry."] },
  eat: { group: "form", fit: eat, says: ["Something to eat, not a drink.", "I'm properly hungry, so not a drink."] },
  warm: {
    group: "heat", says: ["Something served hot.", "I'm chilly, so make it hot."],
    fit: feels("hot"),
  },
  cold: {
    group: "heat", says: ["Something served cold.", "Nothing hot. I've been in the sun."],
    fit: feels("cold"),
  },
  sweet: {
    group: "taste", says: ["Something sweet.", "I have a sweet tooth today."],
    fit: feels("sweet"),
  },
  savoury: {
    group: "taste", says: ["Something savoury.", "Not dessert. Something savoury."],
    fit: feels("savoury"),
  },
  crunchy: {
    group: "bite", says: ["It has to have some crunch.", "Something crunchy."],
    fit: feels("crunchy"),
  },
  hands: {
    group: "bite", says: ["Something I can eat with my hands.", "Finger food, please."],
    fit: feels("hands"),
  },
  spoon: {
    group: "bite", says: ["Something to eat with a spoon.", "Just hand me a spoon."],
    fit: feels("spoon"),
  },
  fish: { group: "has", fit: uses("fish"), says: ["Something from the sea."] },
  meat: { group: "has", fit: meaty, says: ["Something with meat in it."] },
  egg: { group: "has", fit: nearly(uses("egg"), "mayo", "hollandaise", "pasta", "lasagnesheets"), says: ["There should be egg in it somewhere.", "Made with egg, even if I can't see it."] },
  fruit: { group: "has", fit: id => { const f = uses("berry", "orchard", "trop")(id); return f === true && savoury(id) === true ? "maybe" : f; }, says: ["Made with fruit.", "Something fruity."] },
  dairy: { group: "has", fit: nearly(uses("milk", "fine"), "hollandaise", "pesto", "sweet4", "sweet5", "caramel"), says: ["With milk, butter or cheese in it.", "Made with something from the dairy."] },
  flour: { group: "has", fit: id => (uses("flour")(id) && !floury(id) ? "maybe" : nearly(uses("flour"), "udon", "soy")(id)), says: ["Something made with flour."] },
  chocolate: { group: "has", fit: id => factsOf(id).parts.has("sweet4") || factsOf(id).parts.has("sweet5"), says: ["Chocolate has to be involved."] },
  coffee: { group: "has", fit: id => (has("decaf")(id) ? "maybe" : uses("bean", "tea")(id)), says: ["Coffee or tea in it, to wake me up."] },
  chicken: { group: "has", fit: nearly(has("chick1", "chick2", "thigh", "chick3", "chick4"), "duck", "turkey"), says: ["Chicken, please.", "There has to be chicken in it."] },
  cream: { group: "has", fit: has("cream"), says: ["With cream.", "I'd like cream on it, or in it."] },
  cheese: { group: "part", fit: has("milk4", "milk5", "fine1", "fine2", "fine3", "fine4", "feta", "goat", "gouda"), says: ["With cheese.", "There should be cheese."] },
  tomato: { group: "part", fit: nearly(has("salad4", "tomsauce"), "ketchup", "bbqsauce"), says: ["With tomato in it."] },
  potato: { group: "part", fit: nearly(has("root4"), "sweetpot"), says: ["Potatoes, in any form."] },
  carrot: { group: "part", fit: has("root3"), says: ["Made with carrot."] },
  onion: { group: "part", fit: has("root2"), says: ["With onion in it."] },
  bready: { group: "part", fit: nearly(has("bread", "buns", "baguette", "bagel"), "steambuns", "naan", "spicebuns-prep", "softtortilla", "crumbs", "bananabread", "gingerbread", "croissant"), says: ["With bread, a bun or a bagel."] },
  pastry: { group: "part", fit: nearly(has("pastry"), "choux", "fishpie", "limepie"), says: ["Made with pastry."] },
  pasta: { group: "part", fit: has("pasta", "lasagnesheets"), says: ["Pasta, please."] },
  pork: { group: "part", fit: nearly(has("pork", "ribs"), "meat1", "meat2", "cured1", "cured2", "cured3", "prosciutto"), says: ["Pork, if you have it."] },
  lamb: { group: "part", fit: has("lamb"), says: ["I fancy some lamb."] },
  bacon: { group: "part", fit: has("meat1"), says: ["With bacon."] },
  beef: { group: "part", fit: nearly(has("meat3", "meat4", "joint"), "pastrami"), says: ["Made with beef."] },
  lettuce: { group: "part", fit: has("salad1", "salad2"), says: ["With some lettuce in it."] },
  strawberry: { group: "part", fit: has("fruit2"), says: ["Made with strawberries."] },
  banana: { group: "part", fit: has("fruit4"), says: ["With banana."] },
  tealeaf: { group: "part", fit: uses("tea"), says: ["Made with tea."] },
  apple: { group: "part", fit: has("apple"), says: ["Made with apple."] },
  berries: { group: "part", fit: nearly(has("fruit2", "blueb", "raspb", "blackb"), "fruit1", "grape"), says: ["With berries of some kind."] },
  yogurt: { group: "part", fit: has("yogurt"), says: ["With yogurt in it."] },
  oats: { group: "part", fit: has("oats"), says: ["Made with oats."] },
  beans: { group: "part", fit: nearly(has("kidney", "chickpeas", "gbeans"), "peas"), says: ["With beans or chickpeas."] },
  vanilla: { group: "flavour", fit: nearly(has("syr1"), "vanilla"), says: ["A shot of vanilla in it."] },
  caramel: { group: "flavour", fit: has("syr2", "caramel"), says: ["Made with caramel."] },
  hazelnut: { group: "flavour", fit: nearly(has("syr3"), "hazel"), says: ["Hazelnut flavour."] },
  maple: { group: "flavour", fit: has("syr5"), says: ["Sweetened with maple syrup."] },
  peppermint: { group: "flavour", fit: id => has("syr4")(id) || (has("green2")(id) ? "maybe" : false), says: ["Tasting of peppermint."] },
  bigcoffee: { group: "size", fit: has("xlcoffee"), says: ["The biggest coffee you do.", "It's going to be a long day. XL, please."] },
  decaf: { group: "size", fit: has("decaf"), says: ["Decaf, or I'll never sleep."] },
  smoky: { group: "way", fit: nearly(cooked("d-smoker"), "teasalmon", "smokeburger"), says: ["Something smoky.", "From the smoker."] },
  slow: { group: "way", fit: nearly(cooked("d-slow"), "brisket"), says: ["Something cooked low and slow."] },
  stand: { group: "way", fit: id => RECIPE_FOR[id]?.via === "glass3" || (["cheesecake", "coconutcake"].includes(id) ? "maybe" : false), says: ["Something fit for a cake stand."] },
  blended: { group: "way", fit: cooked("d-blender"), says: ["Something out of the blender."] },
  spice: { group: "has", fit: nearly(uses("spice"), "bbqsauce", "syr6", "syr7", "pesto", "hummus"), says: ["Made with chilli, ginger, garlic or another spice.", "Something from the spice rack."] },
  rice: { group: "has", fit: nearly(has("rice2", "rice3", "udon", "rice4"), "pasta", "rice1"), says: ["Rice or noodles in it."] },
  mushroom: { group: "has", fit: nearly(has("mush1", "mush2", "mush3", "oyster", "porcini"), "mush4"), says: ["There have to be mushrooms."] },
  nut: { group: "has", fit: nearly(uses("nut"), "syr3", "pesto"), says: ["Made with nuts or honey."] },
  nodairy: { group: "lacks", fit: not(id => CLUES.dairy.fit(id)), says: ["No milk, butter or cheese.", "No dairy, please."] },
  noegg: { group: "lacks", fit: not(id => CLUES.egg.fit(id)), says: ["No egg in it at all.", "I can't have egg."] },
  noflour: { group: "lacks", fit: not(id => CLUES.flour.fit(id)), says: ["Nothing made with flour.", "No flour for me."] },
  vegetarian: { group: "lacks", fit: id => { const m = meaty(id), f = uses("fish")(id); return !m && !f ? true : m === true || f === true ? false : "maybe"; }, says: ["No meat and no fish."] },
  nosugar: { group: "lacks", fit: not(sugary), says: ["No added sugar, syrup or chocolate."] },
  baked: { group: "way", fit: cooked("d-oven", "d-clay"), says: ["Something the oven had a part in.", "Baked, or made with something baked."] },
  nooven: { group: "way", fit: id => !cooked("d-oven", "d-clay")(id), says: ["Nothing that's been near an oven.", "No baking involved."] },
  fried: { group: "way", fit: cooked("d-pan", "d-fryer", "d-wok"), says: ["Something from the frying pan, wok or fryer."] },
  nofry: { group: "way", fit: id => !cooked("d-pan", "d-fryer", "d-wok")(id), says: ["Nothing fried."] },
  pot: { group: "way", fit: cooked("d-pot"), says: ["Something made in a pot."] },
  steamed: { group: "way", fit: cooked("d-steamer"), says: ["Something out of a steamer."] },
  clay: { group: "way", fit: cooked("d-clay"), says: ["Something from the clay oven."] },
  grill: { group: "way", fit: cooked("d-grill"), says: ["Something off the grill."] },
};

// The menu is long and every riddle goes through all of it, so each answer is worked out once.
for (const c of Object.values(CLUES)) {
  const { fit } = c, known = new Map<string, Fit>();
  c.fit = id => {
    let f = known.get(id);
    if (f === undefined) known.set(id, (f = fit(id)));
    return f;
  };
}

/** Boxes and baskets of ingredients: fine as plain orders, but nobody craves them. */
const NOT_A_DISH = new Set(["egg4", "corn3"]);
export const isDish = (id: string): boolean => !!ITEMS[id]?.serve && !NOT_A_DISH.has(id);

export const fits = (clue: string, dish: string): boolean => CLUES[clue].fit(dish) !== false;
export const fitsAll = (clues: string[], dish: string): boolean => clues.every(c => fits(c, dish));

/** At most this many dishes on the menu may fit every clue. */
export const MOST_ANSWERS = 6;

/**
 * Three clues that are plainly true of `dish`, or four when the menu is too long for three. At least one needs a look
 * at the recipe, and only a few dishes on the menu satisfy them all.
 */
export function writeRiddle(dish: string, menu: string[], rng: () => number): string[] | null {
  const about = Object.keys(CLUES).filter(k => CLUES[k].fit(dish) === true);
  for (let go = 0; go < 60; go++) {
    const most = go < 25 ? 3 : 4;
    const chosen: string[] = [];
    let left = menu;
    const bag = [...about];
    while (chosen.length < most && bag.length) {
      const [k] = bag.splice(Math.floor(rng() * bag.length), 1);
      if (chosen.some(c => CLUES[c].group === CLUES[k].group)) continue;
      const next = left.filter(d => fits(k, d));
      if (next.length === left.length) continue;
      chosen.push(k);
      left = next;
    }
    // "Made with strawberries" says all that "made with fruit" does. Better a set where every clue counts, if one turns up.
    if (go % 25 < 18 && chosen.some(c => menu.filter(d => chosen.every(k => k === c || fits(k, d))).length === left.length)) continue;
    if (chosen.length === most && left.length <= MOST_ANSWERS && chosen.some(c => ["has", "lacks", "way", "size", "flavour", "part"].includes(CLUES[c].group))) {
      const rank = ["form", "size", "heat", "taste", "bite", "flavour", "part", "has", "way", "lacks"];
      return chosen.sort((a, b) => rank.indexOf(CLUES[a].group) - rank.indexOf(CLUES[b].group));
    }
  }
  return null;
}
