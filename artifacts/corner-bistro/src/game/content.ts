// Everything there is to grow, cook and serve. The rules live in engine.ts, the drawings in ../art.

import { COFFEES, SYRUPS } from "./coffee.ts";
import { MENU } from "./menu.ts";

export type ItemKind = "food" | "gen" | "device";

export interface ItemDef {
  id: string;
  name: string;
  kind: ItemKind;
  /** Merge chain and 1-based step within it, for ingredients that merge. */
  chain?: string;
  tier?: number;
  /** Can a customer order it? */
  serve: boolean;
  /** Part of a regular's secret dish: which of FAVOURITES, and which step makes it. Hidden until that step is worked out. */
  secret?: { of: number; step: number };
  /** Won by solving this level's board puzzle, and unknown until then. */
  puzzle?: number;
  /** Not on offer before this level, even if it could be made sooner. */
  from?: number;
  /** Kitchenware rather than food: bottles and bowls. */
  tool?: boolean;
  /** An ingredient that customers only order from this level, though it is there to cook with sooner. */
  servedFrom?: number;
  /** The part of the menu it is on. */
  shelf?: string;
  /** How it is served, tastes and is eaten, for riddles. See menu.ts. */
  feel?: string;
}

export interface ChainDef {
  id: string;
  name: string;
  /** The stall it comes from. Bottles have none: they are what is left of milk. */
  gen?: string;
  items: string[];
}

export interface GenDef {
  id: string;
  name: string;
  level: number;
  chains: string[];
}

export interface DeviceDef {
  id: string;
  name: string;
  level: number;
  verb: string;
}

export interface Recipe {
  out: string;
  /** Device id; "empty" for pouring it out; or a bowl or stand, which is used up. */
  via: string;
  inputs: string[];
  /** Another way to a dish that has a recipe already: starting from a simpler one, such as syrup into a finished latte. */
  alt?: boolean;
}

export const ITEMS: Record<string, ItemDef> = {};
export const CHAINS: Record<string, ChainDef> = {};
export const RECIPES: Recipe[] = [];

export const GENS: GenDef[] = [
  { id: "g-coffee", name: "Drinks cart", level: 1, chains: ["bean", "tea", "milk"] },
  { id: "g-pantry", name: "Pantry", level: 2, chains: ["flour", "sweet"] },
  { id: "g-cooler", name: "Meat cooler", level: 3, chains: ["egg", "meat", "chick"] },
  { id: "g-fruit", name: "Fruit stall", level: 4, chains: ["berry", "orchard"] },
  { id: "g-veg", name: "Vegetable crate", level: 5, chains: ["salad", "root", "corn"] },
  { id: "g-market", name: "Spice market", level: 7, chains: ["sauce", "spice", "rice"] },
  { id: "g-syrup", name: "Syrup bar", level: 8, chains: ["syr", "ice"] },
  { id: "g-fish", name: "Fishmonger", level: 9, chains: ["fish"] },
  { id: "g-garden", name: "Kitchen garden", level: 16, chains: ["green", "mush"] },
  { id: "g-island", name: "Island cart", level: 22, chains: ["trop", "nut"] },
  { id: "g-deli", name: "Deli counter", level: 30, chains: ["cured", "fine"] },
];

export const DEVICES: DeviceDef[] = [
  { id: "d-coffee", name: "Coffee machine", level: 1, verb: "Brew" },
  { id: "d-board", name: "Prep station", level: 1, verb: "Prepare" },
  { id: "d-oven", name: "Oven", level: 2, verb: "Bake" },
  { id: "d-pan", name: "Frying pan", level: 3, verb: "Fry" },
  { id: "d-blender", name: "Blender", level: 4, verb: "Blend" },
  { id: "d-pot", name: "Soup pot", level: 6, verb: "Simmer" },
  { id: "d-grill", name: "Grill", level: 10, verb: "Grill" },
  { id: "d-fryer", name: "Deep fryer", level: 12, verb: "Deep-fry" },
  { id: "d-freezer", name: "Ice cream freezer", level: 14, verb: "Freeze" },
  { id: "d-wok", name: "Wok", level: 18, verb: "Stir-fry" },
  { id: "d-steamer", name: "Bamboo steamer", level: 20, verb: "Steam" },
  { id: "d-waffle", name: "Waffle iron", level: 24, verb: "Press" },
  { id: "d-clay", name: "Clay oven", level: 28, verb: "Roast" },
  { id: "d-smoker", name: "Smoker", level: 36, verb: "Smoke" },
  { id: "d-slow", name: "Slow cooker", level: 44, verb: "Slow-cook" },
];

for (const g of GENS) ITEMS[g.id] = { id: g.id, name: g.name, kind: "gen", serve: false };
for (const d of DEVICES) ITEMS[d.id] = { id: d.id, name: d.name, kind: "device", serve: false };

/** A merge line, easiest first, as "id:Name, ..."; without an id it is the line's own and its place in it. A star marks what customers order as it is. */
function chain(id: string, name: string, steps: string) {
  const gen = GENS.find(g => g.chains.includes(id))?.id;
  CHAINS[id] = { id, name, gen, items: [] };
  steps.split(", ").forEach((word, i) => {
    const [, star, own, called] = /^(\*?)(?:(\w+):)?(.+)$/.exec(word)!;
    const item = own ?? `${id}${i + 1}`;
    CHAINS[id].items.push(item);
    ITEMS[item] = { id: item, name: called, kind: "food", chain: id, tier: i + 1, serve: !!star };
  });
}

chain("bean", "Coffee", "Coffee bean, Handful of beans, Ground coffee, Decaf tin, Bag of beans, Sack of coffee");
chain("tea", "Tea", "Tea leaf, Tea bag, *Cup of tea, tea6:Matcha powder, *tea4:Teapot, *tea5:Afternoon tea");
chain("milk", "Dairy", "*Bottle of milk, Milk jug, Butter, Cheese, cream:Cream, *yogurt:Yogurt, *milk5:Cheese wheel");
chain("flour", "Flour and pasta", "Wheat, Flour, oats:Oats, crumbs:Breadcrumbs, pasta:Pasta, softtortilla:Tortillas, lasagnesheets:Pasta sheets");
chain("sweet", "Sweet things", "Sugar cube, Sugar bowl, Golden syrup, *Chocolate bar, marsh:Marshmallows, caramel:Caramel, *sweet5:Box of chocolates");
chain("egg", "Eggs", "Egg, Two eggs, Box of eggs, quail:Quail eggs, duckegg:Duck egg, *egg4:Egg basket");
chain("meat", "Meat", "Bacon rasher, Sausage, Minced beef, pork:Pork chop, meat4:Raw steak, ribs:Rack of ribs, lamb:Leg of lamb, joint:Beef joint");
chain("chick", "Poultry", "Chicken wing, Drumstick, thigh:Chicken thigh, chick3:Chicken breast, chick4:Whole chicken, duck:Duck, turkey:Turkey");
chain("berry", "Berries and melon", "fruit1:Cherries, fruit2:Strawberry, blueb:Blueberries, raspb:Raspberries, blackb:Blackberries, *grape:Grapes, *melon:Watermelon");
chain("orchard", "Orchard fruit", "apple:Apple, fruit3:Lemon, trop2:Orange, fruit4:Banana, pear:Pear, peach:Peach, pomeg:Pomegranate");
chain("salad", "Salad vegetables", "Lettuce leaf, Lettuce, celery:Celery, salad3:Cucumber, salad4:Tomato, courgette:Courgette, salad5:Sweet pepper, aubergine:Aubergine");
chain("root", "Roots", "Radish, Onion, Carrot, Potato, beet:Beetroot, sweetpot:Sweet potato, parsnip:Parsnip, root5:Pumpkin");
chain("corn", "Corn and beans", "Corn kernels, Corn on the cob, peas:Peas, gbeans:Green beans, kidney:Kidney beans, chickpeas:Chickpeas, *corn3:Corn basket");
chain("sauce", "Sauces", "ketchup:Ketchup, mustard:Mustard, mayo:Mayonnaise, tomsauce:Tomato sauce, bbqsauce:Barbecue sauce, soy:Soy sauce, pesto:Pesto, hollandaise:Hollandaise");
chain("spice", "Spices", "Chilli, Ginger, Garlic, Spice blend, cinnamon:Cinnamon sticks, currypaste:Curry paste, saffron:Saffron");
chain("rice", "Rice, noodles and tofu", "Grains of rice, Cup of rice, Sack of rice, udon:Thick noodles, nori:Seaweed sheets, tofu:Tofu, rice4:Rice noodles");
chain("syr", "Syrups", "Vanilla syrup, Caramel syrup, Hazelnut syrup, Peppermint syrup, Maple syrup, Pumpkin spice syrup, Gingerbread syrup");
chain("ice", "Ice", "Ice cube, Glass of ice, Crushed ice, *lolly:Ice lolly, *snowcone:Snow cone");
chain("fish", "Seafood", "Prawn, Mussels, squid:Squid, fish3:White fish, fish4:Salmon, tuna:Tuna, crab:Crab, fish5:Lobster");
chain("green", "Greens", "Basil, Mint, Spinach, kale:Kale, green4:Broccoli, cauli:Cauliflower, asparagus:Asparagus, green5:Avocado");
chain("mush", "Mushrooms", "Button mushroom, Brown mushrooms, Flat mushroom, oyster:Oyster mushrooms, porcini:Porcini, mush4:Truffle");
chain("trop", "Island fruit", "Lime, kiwi:Kiwi, fruit5:Pineapple, trop3:Mango, trop4:Coconut, papaya:Papaya, passion:Passion fruit, *trop5:Fruit hamper");
chain("nut", "Nuts and honey", "Almonds, Walnuts, hazel:Hazelnuts, cashew:Cashews, pist:Pistachios, nut3:Peanut butter, nut4:Honey pot");
chain("cured", "Cured meat and pickles", "Ham, Salami, Chorizo, pickles:Pickles, *olives:Olives, pastrami:Pastrami, prosciutto:Prosciutto");
chain("fine", "Fine cheese", "Mozzarella, feta:Feta, goat:Goat's cheese, gouda:Gouda, fine2:Blue cheese, fine3:Brie, fine4:Parmesan");
chain("glass", "Bottles and bowls", "Empty bottle, Mixing bowl, Cake stand");

/** The few ingredients people order as they are. */
for (const [id, feel, from] of [
  ["tea3", "drink hot sweet? savoury?"], ["tea4", "drink hot sweet? savoury?", 2], ["tea5", "drink? hot? cold? sweet? savoury? hands?", 12],
  ["milk1", "drink cold? hot? sweet? savoury?"], ["milk5", "cold savoury hands?", 13], ["yogurt", "cold sweet? savoury? spoon", 6],
  ["sweet4", "cold? hot? sweet hands crunchy?", 2], ["sweet5", "cold? hot? sweet hands", 9], ["egg4", "", 10], ["corn3", "", 12],
  ["grape", "cold sweet hands", 7], ["melon", "cold sweet hands", 9], ["trop5", "cold sweet hands", 30],
  ["lolly", "cold sweet hands", 11], ["snowcone", "cold sweet spoon? hands?", 15], ["olives", "cold? hot? savoury hands", 34],
] as [string, string, number?][]) Object.assign(ITEMS[id], { feel, ...(from ? { servedFrom: from } : {}) });

/** Dough: empty two bottles of milk, merge them into a bowl, and mix flour, milk and an egg in it. */
export const DOUGH_LEVEL = 3;
for (const id of CHAINS.glass.items) Object.assign(ITEMS[id], { tool: true, from: DOUGH_LEVEL });
RECIPES.push({ out: "glass1", via: "empty", inputs: ["milk1"] });
/** Two bowls make a cake stand. Like a bowl it is filled on the board, and goes out with the cake. */
export const STAND_LEVEL = 7;
ITEMS.glass3.from = STAND_LEVEL;

/** Dishes added while this is set go on the menu at that level. */
let from = 0;

/** A dish and how to make it. `serve: false` marks steps nobody would order on their own. */
function dish(id: string, name: string, via: string, inputs: string[], serve = true) {
  ITEMS[id] = { id, name, kind: "food", serve, ...(from ? { from } : {}) };
  RECIPES.push({ out: id, via, inputs });
}

/** The parts of the menu, in the order they are shown. */
export const SHELVES: { id: string; name: string }[] = [
  { id: "coffee", name: "Coffee and tea" }, { id: "juice", name: "Juices and smoothies" }, { id: "bakery", name: "Bakery" }, { id: "stand", name: "Fancy cakes" },
  { id: "sweets", name: "Puddings and ices" }, { id: "breakfast", name: "Breakfast" }, { id: "sandwich", name: "Sandwiches and burgers" }, { id: "pizza", name: "Pizza" },
  { id: "pasta", name: "Pasta" }, { id: "salad", name: "Salads and cold plates" }, { id: "soup", name: "Soups and stews" }, { id: "veg", name: "Vegetables and sides" },
  { id: "fish", name: "Fish and seafood" }, { id: "meat", name: "Meat and poultry" }, { id: "rice", name: "Rice, noodles and curry" },
];

/** Prizes of the board puzzles, one for each level. See puzzles.ts. */
export const PUZZLE_DISHES: Record<number, string> = {};

// menu.ts, one dish a line.
const VESSELS: Record<string, string> = { bowl: "glass2", stand: "glass3" };
let shelf = "";
for (const line of MENU.trim().split("\n")) {
  if (line[0] === "#") { shelf = line.slice(2); continue; }
  const [how, name, feel] = line.split(" | ");
  const [level, word, via, inputs] = how.split(" ");
  const part = word[0] === "-", id = part ? word.slice(1) : word;
  from = Number(level.replace("P", ""));
  dish(id, name, VESSELS[via] ?? "d-" + via, inputs.split("+"), !part);
  Object.assign(ITEMS[id], { shelf, ...(feel ? { feel } : {}) });
  if (level[0] === "P") {
    ITEMS[id].puzzle = from;
    PUZZLE_DISHES[from] = id;
  }
}
// The coffee menu: every mix of size, milk, syrup and ice, put together on the prep station.
const BASE = { single: "espresso", decaf: "decaf", xl: "xlcoffee" };
for (const c of COFFEES) {
  if (c.id === BASE[c.size]) continue;
  from = c.level;
  dish(c.id, c.name, "d-board", [BASE[c.size], ...(c.milk ? ["milk1"] : []), ...(c.syrup ? [`syr${SYRUPS.indexOf(c.syrup) + 1}`] : []), ...(c.ice ? ["ice2"] : [])]);
  Object.assign(ITEMS[c.id], { shelf: "coffee", feel: `drink ${c.ice ? "cold" : "hot"} ${c.syrup ? "sweet" : "sweet? savoury?"}` });
}
from = 0;

// Something put together on the prep station can be added to: a finished latte and a shot of
// vanilla make a vanilla latte, just as espresso, milk and vanilla do.
const PREP = RECIPES.filter(r => r.via === "d-board");
for (const big of PREP) for (const small of PREP)
  if (small.inputs.length < big.inputs.length && small.inputs.every(i => big.inputs.includes(i)))
    RECIPES.push({ out: big.out, via: "d-board", inputs: [small.out, ...big.inputs.filter(i => !small.inputs.includes(i))], alt: true });

// ---------------------------------------------------------------------------
// Regulars' secret dishes. SPOILERS BELOW.
//
// The player sees only the name and picture of the finished dish and works out
// two steps by experiment. The first makes something new; the second always
// includes it. Once solved, both are ordinary recipes.
// ---------------------------------------------------------------------------

/** One secret dish. The first sixteen are each regular's first, the next sixteen their second. */
export interface Favourite {
  person: number;
  dish: string;
  steps: [Recipe, Recipe];
}
export const NAMES = ["Rosie", "Amara", "Theo", "Margaret", "Leila", "Marcus", "Walter", "Sofia", "Desmond", "Freya", "Diego", "Nia", "Dorothy", "Hassan", "Priya", "Callum"];
/** Things to work out behind every regular's dish. */
export const SECRET_STEPS = 2;
export const FAVOURITES: Favourite[] = [];

function favourite(name: string, dishId: string, dishName: string, [prep, via1, in1]: [string, string, string[]], [via2, in2]: [string, string[]]) {
  const secret = FAVOURITES.length;
  const first = `${dishId}-prep`;
  dish(first, prep, via1, in1, false);
  dish(dishId, dishName, via2, [first, ...in2]);
  ITEMS[first].secret = { of: secret, step: 0 };
  ITEMS[dishId].secret = { of: secret, step: 1 };
  FAVOURITES.push({ person: NAMES.indexOf(name), dish: dishId, steps: [RECIPES[RECIPES.length - 2], RECIPES[RECIPES.length - 1]] });
}

// In the order of the faces in ../art/people.ts.
favourite("Rosie", "bakedcod", "Baked cod with carrots", ["Glazed carrots", "d-pan", ["root3", "milk3", "sweet3"]], ["d-oven", ["fish3", "fruit3"]]);
favourite("Amara", "tealoaf", "Golden tea loaf", ["Tea-soaked cherries", "d-pot", ["tea3", "sweet2", "fruit1"]], ["d-oven", ["flour2", "egg2"]]);
favourite("Theo", "wakeup", "Wake-up muffins", ["Coffee chocolate", "d-pot", ["espresso", "sweet4"]], ["d-oven", ["flour2", "egg1"]]);
favourite("Margaret", "oniontart", "Cheese and onion tart", ["Golden onions", "d-pan", ["root2", "milk3"]], ["d-oven", ["pastry", "milk4"]]);
favourite("Leila", "stuffedpeppers", "Stuffed peppers", ["Savoury filling", "d-pan", ["meat3", "root2", "salad4"]], ["d-oven", ["salad5", "milk4"]]);
favourite("Marcus", "steaksandwich", "Steakhouse sandwich", ["Steak and onions", "d-pan", ["meat4", "root2"]], ["d-board", ["bread", "mustard"]]);
favourite("Walter", "cottagepie", "Cottage pie", ["Savoury mince", "d-pan", ["meat3", "root2", "root3"]], ["d-oven", ["mash"]]);
favourite("Sofia", "seafoodpasta", "Fisherman's pasta", ["Seafood sauce", "d-pan", ["fish2", "salad4", "spice3"]], ["d-pot", ["pasta", "fish1"]]);
favourite("Desmond", "pumpkinloaf", "Pumpkin loaf", ["Sweet pumpkin", "d-pot", ["root5", "sweet2"]], ["d-oven", ["flour2", "egg2"]]);
favourite("Freya", "cheesecake", "Strawberry cheesecake", ["Biscuit base", "d-board", ["cookie", "milk3"]], ["d-freezer", ["milk4", "jam"]]);
favourite("Diego", "tacos", "Crispy beef tacos", ["Seasoned beef", "d-pan", ["meat3", "spice4"]], ["d-grill", ["softtortilla", "milk4"]]);
favourite("Nia", "teasalmon", "Tea-smoked salmon", ["Smoking mix", "d-board", ["tea1", "sweet1", "rice1"]], ["d-oven", ["fish4"]]);
favourite("Dorothy", "breadpudding", "Bread and butter pudding", ["Buttered bread", "d-board", ["bread", "milk3"]], ["d-oven", ["egg2", "milk1"]]);
favourite("Hassan", "shakshuka", "Shakshuka", ["Pepper sauce", "d-pan", ["salad4", "salad5", "root2"]], ["d-pan", ["egg3"]]);
favourite("Priya", "crepes", "Banana crêpes", ["Lacy crêpes", "d-pan", ["flour2", "milk2", "egg1"]], ["d-board", ["fruit4", "caramel"]]);
favourite("Callum", "sausagerolls", "Sausage rolls", ["Unbaked sausage rolls", "d-board", ["pastry", "meat2", "root2"]], ["d-oven", ["egg1"]]);

// Second favourites, asked for once the first is on the menu.
from = 19;
favourite("Rosie", "harbourstew", "Harbour stew", ["Garlic tomatoes", "d-pot", ["tomsauce", "spice3", "root2"]], ["d-pot", ["fish2", "fish3"]]);
from = 23;
favourite("Amara", "spicedtea", "Spiced milk tea", ["Toasted spices", "d-pan", ["spice2", "spice4", "cinnamon"]], ["d-pot", ["tea3", "milk1"]]);
from = 20;
favourite("Theo", "coffeeice", "Coffee ice cream", ["Sweet espresso", "d-pot", ["espresso", "sweet2"]], ["d-freezer", ["cream"]]);
from = 27;
favourite("Margaret", "stroganoff", "Mushroom stroganoff", ["Buttery mushrooms", "d-pan", ["mush2", "milk3", "root2"]], ["d-pot", ["mustard", "cream"]]);
from = 32;
favourite("Leila", "jewelledrice", "Jewelled rice", ["Buttered almonds", "d-pan", ["nut1", "milk3"]], ["d-pot", ["rice2", "pomeg"]]);
from = 22;
favourite("Marcus", "chilli", "Bowl of chilli", ["Spiced beef", "d-pan", ["meat3", "spice1", "root2"]], ["d-pot", ["kidney", "tomsauce"]]);
from = 21;
favourite("Walter", "toad", "Toad in the hole", ["Smooth batter", "d-board", ["flour2", "egg2", "milk1"]], ["d-oven", ["meat2"]]);
from = 24;
favourite("Sofia", "paella", "Paella", ["Golden rice", "d-pan", ["rice2", "saffron"]], ["d-pan", ["fish1", "fish2"]]);
from = 33;
favourite("Desmond", "jerkfish", "Jerk fish", ["Hot lime marinade", "d-blender", ["spice1", "trop1", "spice4"]], ["d-grill", ["fish3"]]);
from = 25;
favourite("Freya", "spicebuns", "Spiced swirl buns", ["Spiced dough", "d-board", ["dough", "spice4", "sweet3"]], ["d-oven", ["milk3"]]);
from = 26;
favourite("Diego", "enchiladas", "Enchiladas", ["Chilli sauce", "d-pot", ["tomsauce", "spice1"]], ["d-oven", ["softtortilla", "chick3", "milk4"]]);
from = 28;
favourite("Nia", "teaice", "Green tea ice cream", ["Matcha milk", "d-pot", ["tea6", "milk2"]], ["d-freezer", ["sweet1"]]);
from = 30;
favourite("Dorothy", "trifle", "Cherry trifle", ["Cherry sponge", "d-board", ["cake", "fruit1"]], ["d-freezer", ["cream"]]);
from = 35;
favourite("Hassan", "koftas", "Minted koftas", ["Herby mince", "d-board", ["lamb", "green2", "spice3"]], ["d-clay", ["yogurt"]]);
from = 29;
favourite("Priya", "samosas", "Samosas", ["Spiced potato", "d-pan", ["root4", "spice4", "peas"]], ["d-fryer", ["pastry"]]);
from = 31;
favourite("Callum", "toffeepudding", "Sticky toffee pudding", ["Pudding batter", "d-board", ["flour2", "egg1", "milk3"]], ["d-steamer", ["caramel"]]);
from = 0;

// ---------------------------------------------------------------------------
// Derived facts
// ---------------------------------------------------------------------------

/** A name in the middle of a sentence. "XL" and "BLT" stay as they are. */
export const lowName = (id: string): string => ITEMS[id].name.replace(/\S+/g, w => (w.length > 1 && w === w.toUpperCase() ? w : w.toLowerCase()));

export const RECIPE_FOR: Record<string, Recipe> = Object.fromEntries(RECIPES.filter(r => !r.alt).map(r => [r.out, r]));
const WAYS = new Map<string, Recipe[]>();
for (const r of RECIPES) if (!ITEMS[r.out].chain) WAYS.set(r.out, [...(WAYS.get(r.out) ?? []), r]);
/** The way to make something that leaves the least to do, given what is there already: an iced coffee only needs syrup and milk to be an iced vanilla latte. Food already in a device counts for what that device makes: `filled` lists such devices, or `have` names it as "d-board:latte". */
export function recipeWith(id: string, have: Record<string, number>, filled: { id: string; hold?: string[] }[] = []): Recipe {
  const main = RECIPE_FOR[id], ways = WAYS.get(id);
  if (!ways || ways.length < 2) return main;
  const known = new Map<string, number>();
  const work = (x: string): number => {
    if (have[x]) return 0;
    let n = known.get(x);
    if (n === undefined) known.set(x, (n = WAYS.has(x) ? Math.min(...WAYS.get(x)!.map(cost)) : effort(x)));
    return n;
  };
  const held = (r: Recipe): string[] => filled.filter(p => p.id === r.via && p.hold!.every(h => r.inputs.includes(h))).reduce<string[]>((most, p) => (p.hold!.length > most.length ? p.hold! : most), []);
  const cost = (r: Recipe): number => {
    const inside = held(r);
    return partsFor(r).reduce((n, i) => n + (inside.includes(i) || have[`${r.via}:${i}`] ? 0 : work(i)), 1);
  };
  return ways.reduce((best, r) => (cost(r) < cost(best) ? r : best), main);
}
const levelOf: Record<string, number> = {};
for (const g of GENS) levelOf[g.id] = g.level;
for (const d of DEVICES) levelOf[d.id] = d.level;

/** Mixing bowls: food goes in as with a device, but the bowl is used up. */
export const isVessel = (id: string): boolean => !!ITEMS[id]?.tool && RECIPES.some(r => r.via === id);
/** Everything a recipe uses up: its ingredients, and the bowl if it is made in one. */
export const partsFor = (r: Recipe): string[] => (isVessel(r.via) ? [...r.inputs, r.via] : r.inputs);

/** Player level at which an item can first be made. */
export function unlockLevel(id: string): number {
  if (levelOf[id] !== undefined) return levelOf[id];
  const def = ITEMS[id];
  if (def.chain) return (levelOf[id] = Math.max(def.from ?? 0, levelOf[CHAINS[def.chain].gen ?? ""] ?? 1));
  const r = RECIPE_FOR[id];
  return (levelOf[id] = Math.max(def.from ?? 0, levelOf[r.via] ?? 1, ...partsFor(r).map(unlockLevel)));
}

/** The level a dish could be made at if the menu did not hold it back: when its stalls and equipment are there. */
export function reachLevel(id: string): number {
  const def = ITEMS[id], r = RECIPE_FOR[id];
  return def.chain || !r ? unlockLevel(id) : Math.max(levelOf[r.via] ?? unlockLevel(r.via), ...r.inputs.map(reachLevel));
}
// The biggest thing in the fish line: a puzzle needs it early, but customers wait until stalls are better.
ITEMS.grilledlobster.servedFrom = 15;
/** The level from which customers order it. */
export const orderedFrom = (id: string): number => Math.max(unlockLevel(id), ITEMS[id].servedFrom ?? 0);

/** What each step of a merge line is worth. Less than doubling, since stalls start further along as they improve. */
const STEP_EFFORT = [1, 2, 3, 5, 8, 12, 17, 23];
const effortOf: Record<string, number> = {};
/** Roughly how many taps and steps an item takes from scratch. Drives rewards and order difficulty. */
export function effort(id: string): number {
  if (effortOf[id] !== undefined) return effortOf[id];
  const def = ITEMS[id];
  if (def.kind !== "food") return 0;
  const made = (r: Recipe) => 1 + partsFor(r).reduce((n, i) => n + effort(i), 0);
  if (def.chain) return (effortOf[id] = CHAINS[def.chain].gen ? STEP_EFFORT[def.tier! - 1] : 2 ** def.tier!);
  return (effortOf[id] = made(RECIPE_FOR[id]));
}

/** What two of these merge into, if anything. */
export function nextInChain(id: string): string | null {
  const def = ITEMS[id];
  return def?.chain ? CHAINS[def.chain].items[def.tier!] ?? null : null;
}

/** Says whether a recipe is known: everything is, except secret dishes not worked out yet. */
export type Knows = (id: string) => boolean;

/** Known recipes on this device that these contents could still become. */
export function deviceMatches(device: string, contents: string[], knows: Knows): Recipe[] {
  return RECIPES.filter(r => r.via === device && contents.every(c => r.inputs.includes(c)) && new Set(contents).size === contents.length && knows(r.out));
}

/** What something goes into, each dish once. The other ways to a dish only count for the dishes they start from, or milk would list them all. */
export function usedIn(id: string, knows: Knows): Recipe[] {
  const list = RECIPES.filter(r => (!r.alt || !ITEMS[id].chain) && partsFor(r).includes(id) && knows(r.out));
  return list.filter((r, i) => list.findIndex(x => x.out === r.out) === i);
}

/** Cooking, mixing and assembling behind a dish, each part once. Getting bottles and bowls does not count, nor does merging. */
export function stepsBehind(id: string, seen = new Set<string>()): number {
  const r = RECIPE_FOR[id];
  if (!r || ITEMS[id].chain || seen.has(id)) return 0;
  seen.add(id);
  return 1 + r.inputs.reduce((n, i) => n + stepsBehind(i, seen), 0);
}
export const MOST_STEPS = 4;

/** Level at which a chain is first good for something. Its stall holds it back until then. */
const chainLevel: Record<string, number> = {};
export const chainFrom = (chain: string): number =>
  chainLevel[chain] ??= Math.min(...CHAINS[chain].items.flatMap(i => [...(ITEMS[i].serve ? [i] : []), ...usedIn(i, x => ITEMS[x].serve && !ITEMS[x].secret && !ITEMS[x].puzzle).map(r => r.out)].map(orderedFrom)));

/** Close relatives: steps of one merge chain, or a food and something made directly from it. */
export function related(a: string, b: string): boolean {
  const chain = ITEMS[a].chain;
  return (!!chain && chain === ITEMS[b].chain) || !!RECIPE_FOR[a]?.inputs.includes(b) || !!RECIPE_FOR[b]?.inputs.includes(a);
}

export const FOODS = Object.values(ITEMS).filter(i => i.kind === "food");
export const MAX_UNLOCK = 60;

/** New orderable dishes at a level, apart from secret and puzzle ones. */
export const newAt = (level: number): string[] => FOODS.filter(f => f.serve && !f.secret && !f.puzzle && orderedFrom(f.id) === level).map(f => f.id);
