// Riddle orders: a customer describes a craving and the player decides which dish fits.
//
// What is in a dish and how it is cooked is read from the recipes, so those clues are
// always exactly true. Taste, warmth and texture are lists; a dish that could go either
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

interface Facts { chains: Set<string>; ways: Set<string>; parts: Set<string> }
const facts = new Map<string, Facts>();
/** Every ingredient family, cooking method and part behind a dish. */
export function factsOf(id: string): Facts {
  const known = facts.get(id);
  if (known) return known;
  const out: Facts = { chains: new Set(), ways: new Set(), parts: new Set([id]) };
  const r = RECIPE_FOR[id];
  if (!r) out.chains.add(ITEMS[id].chain ?? "");
  else {
    out.ways.add(r.via);
    for (const i of r.inputs) {
      const f = factsOf(i);
      f.chains.forEach(x => out.chains.add(x));
      f.ways.forEach(x => out.ways.add(x));
      f.parts.forEach(x => out.parts.add(x));
    }
  }
  facts.set(id, out);
  return out;
}

const uses = (...chains: string[]) => (id: string) => chains.some(c => factsOf(id).chains.has(c));
const without = (...chains: string[]) => (id: string) => !chains.some(c => factsOf(id).chains.has(c));
const cooked = (...ways: string[]) => (id: string) => ways.some(w => factsOf(id).ways.has(w));
const list = (yes: string, maybe = "") => {
  const y = new Set(yes.split(" ")), m = new Set(maybe.split(" "));
  return (id: string): Fit => (y.has(id) ? true : m.has(id) ? "maybe" : false);
};

const drink = list("tropical tea3 tea4 milk1 espresso hotchoc latte cappuccino mocha smoothie milkshake lemonade cooler icedcoffee icedtea", "tea5");
const eat = (id: string): Fit => { const d = drink(id); return d === "maybe" ? d : !d; };

export const CLUES: Record<string, Clue> = {
  drink: { group: "form", fit: drink, says: ["Just something to drink.", "I'm thirsty, not hungry."] },
  eat: { group: "form", fit: eat, says: ["Something to eat, not a drink.", "I'm properly hungry, so not a drink."] },
  warm: {
    group: "heat", says: ["Something served hot.", "I'm chilly, so make it hot."],
    fit: list(
      "croque loadedpotato onionsoup lasagne carbonara surfturf fishpie baconburger fritters tea3 tea4 espresso hotchoc latte cappuccino mocha friedegg pancakes syruppancakes omelette frenchtoast grilledcheese bakedpotato pizza tomatosoup vegsoup pumpkinsoup pomodoro mac mussels crispybacon sausages baconeggs fullbreakfast garlicprawns steak grilledsalmon grilledlobster skewers burger cheeseburger hotdog fries rings batteredfish fishchips steakfrites grilledcorn chowder berrypancakes bakedcod stuffedpeppers cottagepie seafoodpasta tacos shakshuka crepes",
      "syrupbiscuits shortbread toffeedoughnut lemontart chocpopcorn alaska tea5 bread croissant choccroissant cookie muffin doughnut chocdoughnut cherrypie popcorn butterpopcorn caramelpopcorn oniontart steaksandwich teasalmon breadpudding sausagerolls wakeup tealoaf pumpkinloaf jamtoast"),
  },
  cold: {
    group: "heat", says: ["Something served cold.", "Nothing hot. I've been in the sun."],
    fit: list(
      "caprese tropical lemonripple browniesundae milk1 smoothie milkshake lemonade cooler vanilla chocice sorbet icedcoffee icedtea sundae bananasplit gardensalad greeksalad fruitsalad sushi cheesesandwich deli cheesecake",
      "syrupbiscuits shortbread toffeedoughnut lemontart chocpopcorn alaska tea5 milk5 fruit5 sweet4 sweet5 jam jamtoast cake choccake strawberrycake cherrypie bread croissant choccroissant cookie muffin doughnut chocdoughnut popcorn butterpopcorn caramelpopcorn oniontart steaksandwich teasalmon breadpudding sausagerolls wakeup tealoaf pumpkinloaf"),
  },
  sweet: {
    group: "taste", says: ["Something sweet.", "I have a sweet tooth today."],
    fit: list(
      "syrupbiscuits shortbread toffeedoughnut lemontart tropical chocpopcorn lemonripple alaska browniesundae sweet4 sweet5 hotchoc mocha choccroissant cookie muffin cake choccake syruppancakes doughnut chocdoughnut berrypancakes fruitsalad cherrypie strawberrycake jam jamtoast smoothie milkshake lemonade cooler caramelpopcorn vanilla chocice sorbet sundae bananasplit fruit5 tealoaf wakeup pumpkinloaf cheesecake breadpudding crepes",
      "tea3 tea4 tea5 milk1 latte cappuccino icedcoffee icedtea croissant pancakes frenchtoast popcorn"),
  },
  savoury: {
    group: "taste", says: ["Something savoury.", "Not dessert. Something savoury."],
    fit: list(
      "croque loadedpotato onionsoup lasagne carbonara surfturf fishpie baconburger fritters caprese milk5 cheesesandwich friedegg omelette grilledcheese bakedpotato pizza deli gardensalad greeksalad tomatosoup vegsoup pumpkinsoup pomodoro mac mussels crispybacon sausages baconeggs fullbreakfast sushi garlicprawns steak grilledsalmon grilledlobster skewers burger cheeseburger hotdog fries rings batteredfish fishchips steakfrites grilledcorn chowder butterpopcorn bakedcod oniontart stuffedpeppers steaksandwich cottagepie seafoodpasta tacos teasalmon shakshuka sausagerolls",
      "bread tea5 croissant popcorn pancakes frenchtoast"),
  },
  crunchy: {
    group: "bite", says: ["It has to have some crunch.", "Something crunchy."],
    fit: list("syrupbiscuits shortbread chocpopcorn fritters cookie crispybacon fries rings batteredfish fishchips popcorn butterpopcorn caramelpopcorn tacos", "croque baconburger bread gardensalad greeksalad steakfrites sausagerolls sweet4 grilledcheese croissant choccroissant cherrypie oniontart baconeggs fullbreakfast grilledcorn"),
  },
  hands: {
    group: "bite", says: ["Something I can eat with my hands.", "No cutlery needed, please."],
    fit: list(
      "syrupbiscuits shortbread toffeedoughnut baconburger chocpopcorn bread croissant choccroissant cookie muffin cheesesandwich deli pizza burger cheeseburger hotdog fries rings doughnut chocdoughnut popcorn butterpopcorn caramelpopcorn tacos sausagerolls steaksandwich wakeup grilledcheese jamtoast sweet4 sweet5",
      "croque fritters lemontart tea5 grilledcorn crispybacon sushi skewers tealoaf pumpkinloaf cake choccake strawberrycake fruit5 milk5 batteredfish fishchips sausages oniontart cheesecake crepes steakfrites cherrypie"),
  },
  spoon: {
    group: "bite", says: ["Something to eat with a spoon.", "Just hand me a spoon."],
    fit: list("onionsoup lemonripple browniesundae tomatosoup vegsoup pumpkinsoup chowder vanilla chocice sorbet sundae bananasplit", "alaska tropical fishpie lasagne lemontart breadpudding cottagepie shakshuka mac jam fruitsalad seafoodpasta mussels cake choccake strawberrycake cheesecake cherrypie smoothie milkshake"),
  },
  fish: { group: "has", fit: uses("fish"), says: ["Something from the sea."] },
  meat: { group: "has", fit: uses("meat"), says: ["Something with meat in it."] },
  egg: { group: "has", fit: uses("egg"), says: ["There should be egg in it somewhere.", "Made with egg, even if I can't see it."] },
  fruit: { group: "has", fit: uses("fruit"), says: ["Made with fruit.", "Something fruity."] },
  dairy: { group: "has", fit: uses("milk"), says: ["With milk, butter or cheese in it.", "Made with something from the dairy."] },
  flour: { group: "has", fit: uses("flour"), says: ["Something made with flour."] },
  chocolate: { group: "has", fit: id => factsOf(id).parts.has("sweet4") || factsOf(id).parts.has("sweet5"), says: ["Chocolate has to be involved."] },
  coffee: { group: "has", fit: uses("bean", "tea"), says: ["Coffee or tea in it, to wake me up."] },
  nodairy: { group: "lacks", fit: without("milk"), says: ["No milk, butter or cheese.", "No dairy, please."] },
  noegg: { group: "lacks", fit: without("egg"), says: ["No egg in it at all.", "I can't have egg."] },
  noflour: { group: "lacks", fit: without("flour"), says: ["Nothing made with flour.", "No flour for me."] },
  vegetarian: { group: "lacks", fit: without("meat", "fish"), says: ["No meat and no fish."] },
  nosugar: { group: "lacks", fit: without("sweet"), says: ["No added sugar, syrup or chocolate."] },
  baked: { group: "way", fit: cooked("d-oven"), says: ["Something the oven had a part in.", "Baked, or made with something baked."] },
  nooven: { group: "way", fit: id => !cooked("d-oven")(id), says: ["Nothing that's been near an oven.", "No baking involved."] },
  fried: { group: "way", fit: cooked("d-pan", "d-fryer"), says: ["Something from the frying pan or fryer."] },
  nofry: { group: "way", fit: id => !cooked("d-pan", "d-fryer")(id), says: ["Nothing fried."] },
  pot: { group: "way", fit: cooked("d-pot"), says: ["Something that simmered in a pot."] },
  grill: { group: "way", fit: cooked("d-grill"), says: ["Something off the grill."] },
};

/** Boxes and baskets of ingredients: fine as plain orders, but nobody craves them. */
const NOT_A_DISH = new Set(["bean4", "egg4", "corn3"]);
export const isDish = (id: string): boolean => !!ITEMS[id]?.serve && !NOT_A_DISH.has(id);

export const fits = (clue: string, dish: string): boolean => CLUES[clue].fit(dish) !== false;
export const fitsAll = (clues: string[], dish: string): boolean => clues.every(c => fits(c, dish));

/** At most this many dishes on the menu may fit every clue. */
export const MOST_ANSWERS = 6;

/**
 * Three clues that are plainly true of `dish`. Each one rules something out, at least one
 * needs a look at the recipe, and only a few dishes on the menu satisfy them all.
 */
export function writeRiddle(dish: string, menu: string[], rng: () => number): string[] | null {
  const about = Object.keys(CLUES).filter(k => CLUES[k].fit(dish) === true);
  for (let go = 0; go < 40; go++) {
    const chosen: string[] = [];
    let left = menu;
    const bag = [...about];
    while (chosen.length < 3 && bag.length) {
      const [k] = bag.splice(Math.floor(rng() * bag.length), 1);
      if (chosen.some(c => CLUES[c].group === CLUES[k].group)) continue;
      const next = left.filter(d => fits(k, d));
      if (next.length === left.length) continue;
      chosen.push(k);
      left = next;
    }
    if (chosen.length === 3 && left.length <= MOST_ANSWERS && chosen.some(c => ["has", "lacks", "way"].includes(CLUES[c].group))) {
      const rank = ["form", "heat", "taste", "bite", "has", "way", "lacks"];
      return chosen.sort((a, b) => rank.indexOf(CLUES[a].group) - rank.indexOf(CLUES[b].group));
    }
  }
  return null;
}
