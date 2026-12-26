// Everything there is to grow, cook and serve. The rules live in engine.ts, the drawings in ../art.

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
  /** Part of a regular's secret dish: whose, and which step makes it. Hidden until that step is worked out. */
  secret?: { person: number; step: number };
  /** Won by solving this level's board puzzle, and unknown until then. */
  puzzle?: number;
}

export interface ChainDef {
  id: string;
  name: string;
  gen: string;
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
  /** Device id, or "hand" for dropping one item onto another. */
  via: string;
  inputs: string[];
}

export const ITEMS: Record<string, ItemDef> = {};
export const CHAINS: Record<string, ChainDef> = {};
export const RECIPES: Recipe[] = [];

export const GENS: GenDef[] = [
  { id: "g-coffee", name: "Coffee cart", level: 1, chains: ["bean", "tea"] },
  { id: "g-pantry", name: "Pantry", level: 2, chains: ["flour", "sweet"] },
  { id: "g-dairy", name: "Dairy fridge", level: 3, chains: ["milk", "egg"] },
  { id: "g-veg", name: "Vegetable crate", level: 5, chains: ["salad", "root"] },
  { id: "g-meat", name: "Butcher & fishmonger", level: 9, chains: ["meat", "fish"] },
  { id: "g-fruit", name: "Farm stall", level: 14, chains: ["fruit", "corn"] },
];

export const DEVICES: DeviceDef[] = [
  { id: "d-coffee", name: "Coffee machine", level: 1, verb: "Brew" },
  { id: "d-oven", name: "Oven", level: 2, verb: "Bake" },
  { id: "d-pan", name: "Frying pan", level: 4, verb: "Fry" },
  { id: "d-board", name: "Chopping board", level: 6, verb: "Chop" },
  { id: "d-pot", name: "Soup pot", level: 7, verb: "Simmer" },
  { id: "d-grill", name: "Grill", level: 10, verb: "Grill" },
  { id: "d-fryer", name: "Deep fryer", level: 12, verb: "Deep-fry" },
  { id: "d-blender", name: "Blender", level: 15, verb: "Blend" },
  { id: "d-popper", name: "Popcorn popper", level: 16, verb: "Pop" },
  { id: "d-freezer", name: "Ice cream freezer", level: 18, verb: "Freeze" },
];

for (const g of GENS) ITEMS[g.id] = { id: g.id, name: g.name, kind: "gen", serve: false };
for (const d of DEVICES) ITEMS[d.id] = { id: d.id, name: d.name, kind: "device", serve: false };

function chain(id: string, name: string, names: string[], serveTiers: number[]) {
  const gen = GENS.find(g => g.chains.includes(id))!.id;
  CHAINS[id] = { id, name, gen, items: names.map((_, i) => `${id}${i + 1}`) };
  names.forEach((n, i) => {
    ITEMS[`${id}${i + 1}`] = { id: `${id}${i + 1}`, name: n, kind: "food", chain: id, tier: i + 1, serve: serveTiers.includes(i + 1) };
  });
}

chain("bean", "Coffee", ["Coffee bean", "Handful of beans", "Ground coffee", "Coffee tin"], [4]);
chain("tea", "Tea", ["Tea leaf", "Tea bag", "Cup of tea", "Teapot", "Afternoon tea"], [3, 4, 5]);
chain("flour", "Flour", ["Wheat", "Flour", "Dough", "Pastry"], []);
chain("sweet", "Sweet", ["Sugar cube", "Sugar bowl", "Syrup", "Chocolate bar", "Box of chocolates"], [4, 5]);
chain("milk", "Dairy", ["Glass of milk", "Milk jug", "Butter", "Cheese", "Cheese wheel"], [1, 5]);
chain("egg", "Eggs", ["Egg", "Two eggs", "Bowl of eggs", "Egg basket"], [4]);
chain("salad", "Salad", ["Lettuce leaf", "Lettuce", "Cucumber", "Tomato", "Sweet pepper"], []);
chain("root", "Roots", ["Radish", "Onion", "Carrot", "Potato", "Pumpkin"], []);
chain("meat", "Meat", ["Bacon rasher", "Sausage", "Raw patty", "Raw steak"], []);
chain("fish", "Seafood", ["Prawn", "Mussel", "White fish", "Salmon", "Lobster"], []);
chain("fruit", "Fruit", ["Cherries", "Strawberry", "Lemon", "Banana", "Pineapple"], [5]);
chain("corn", "Corn", ["Corn kernels", "Corn on the cob", "Corn basket"], [3]);

/** A dish and how to make it. `serve: false` marks steps nobody would order on their own. */
function dish(id: string, name: string, via: string, inputs: string[], serve = true) {
  ITEMS[id] = { id, name, kind: "food", serve };
  RECIPES.push({ out: id, via, inputs });
}

// Coffee bar
dish("espresso", "Espresso", "d-coffee", ["bean3"]);
dish("hotchoc", "Hot chocolate", "d-coffee", ["sweet4", "milk1"]);
dish("latte", "Latte", "hand", ["espresso", "milk1"]);
dish("cappuccino", "Cappuccino", "hand", ["espresso", "milk2"]);
dish("mocha", "Mocha", "hand", ["latte", "sweet4"]);

// Bakery
dish("bread", "Crusty bread", "d-oven", ["flour3"]);
dish("croissant", "Croissant", "d-oven", ["flour4"]);
dish("choccroissant", "Chocolate croissant", "hand", ["croissant", "sweet4"]);
dish("cookie", "Cookies", "d-oven", ["flour2", "sweet1"]);
dish("muffin", "Muffin", "d-oven", ["flour2", "egg1"]);
dish("cake", "Sponge cake", "d-oven", ["flour2", "egg2", "sweet2"]);
dish("choccake", "Chocolate cake", "d-oven", ["flour2", "egg2", "sweet4"]);
dish("rolls", "Glazed rolls", "hand", ["flour3", "egg1"], false);
dish("buns", "Burger buns", "d-oven", ["rolls"], false);
dish("cheesesandwich", "Cheese sandwich", "hand", ["bread", "milk4"]);

// Breakfast
dish("friedegg", "Fried egg", "d-pan", ["egg1"]);
dish("pancakes", "Pancakes", "d-pan", ["flour2", "milk1"]);
dish("syruppancakes", "Syrup pancakes", "hand", ["pancakes", "sweet3"]);
dish("omelette", "Omelette", "d-pan", ["egg2", "milk4"]);
dish("frenchtoast", "French toast", "d-pan", ["bread", "egg2"]);
dish("grilledcheese", "Toasted cheese", "d-pan", ["cheesesandwich"]);

// Vegetables, pizza, chopping
dish("bakedpotato", "Baked potato", "d-oven", ["root4"]);
dish("pizzabase", "Pizza base", "hand", ["flour3", "salad4"], false);
dish("pizza", "Pizza", "d-oven", ["pizzabase", "milk4"]);
dish("deli", "Deli sandwich", "hand", ["cheesesandwich", "salad4"]);
dish("gardensalad", "Garden salad", "d-board", ["salad2", "salad4"]);
dish("greeksalad", "Greek salad", "d-board", ["salad3", "salad5", "milk4"]);
dish("pasta", "Fresh pasta", "d-board", ["flour3"], false);
dish("rawfries", "Cut potatoes", "d-board", ["root4"], false);
dish("rawrings", "Sliced onion", "d-board", ["root2"], false);

// Pot
dish("tomatosoup", "Tomato soup", "d-pot", ["salad4", "root2"]);
dish("vegsoup", "Vegetable soup", "d-pot", ["root2", "root3"]);
dish("pumpkinsoup", "Pumpkin soup", "d-pot", ["root5", "milk1"]);
dish("pomodoro", "Tomato pasta", "d-pot", ["pasta", "salad4"]);
dish("mac", "Macaroni cheese", "d-pot", ["pasta", "milk4"]);
dish("caramel", "Caramel", "d-pot", ["sweet2", "milk3"], false);
dish("mussels", "Pot of mussels", "d-pot", ["fish2", "milk3"]);

// Meat and fish
dish("crispybacon", "Crispy bacon", "d-pan", ["meat1"]);
dish("sausages", "Fried sausages", "d-pan", ["meat2"]);
dish("baconeggs", "Bacon and eggs", "hand", ["friedegg", "crispybacon"]);
dish("fullbreakfast", "Full breakfast", "hand", ["baconeggs", "sausages"]);
dish("sushi", "Sushi", "d-board", ["fish4", "salad3"]);
dish("garlicprawns", "Butter prawns", "d-pan", ["fish1", "milk3"]);
dish("patty", "Grilled patty", "d-grill", ["meat3"], false);
dish("steak", "Grilled steak", "d-grill", ["meat4"]);
dish("grilledsalmon", "Grilled salmon", "d-grill", ["fish4"]);
dish("grilledlobster", "Grilled lobster", "d-grill", ["fish5"]);
dish("skewers", "Vegetable skewers", "d-grill", ["salad5", "root2"]);
dish("burger", "Hamburger", "hand", ["buns", "patty"]);
dish("cheeseburger", "Cheeseburger", "hand", ["burger", "milk4"]);
dish("hotdog", "Hot dog", "hand", ["buns", "sausages"]);

// Fryer
dish("fries", "Fries", "d-fryer", ["rawfries"]);
dish("rings", "Onion rings", "d-fryer", ["rawrings"]);
dish("batteredfish", "Battered fish", "d-fryer", ["fish3", "flour2"]);
dish("fishchips", "Fish and chips", "hand", ["batteredfish", "fries"]);
dish("steakfrites", "Steak frites", "hand", ["steak", "fries"]);
dish("doughnut", "Doughnut", "d-fryer", ["flour3", "sweet1"]);
dish("chocdoughnut", "Chocolate doughnut", "hand", ["doughnut", "sweet4"]);

// Fruit and corn
dish("berrypancakes", "Berry pancakes", "hand", ["pancakes", "fruit2"]);
dish("fruitsalad", "Fruit salad", "d-board", ["fruit2", "fruit4"]);
dish("rawpie", "Unbaked pie", "hand", ["flour4", "fruit1"], false);
dish("cherrypie", "Cherry pie", "d-oven", ["rawpie"]);
dish("strawberrycake", "Strawberry cake", "hand", ["cake", "fruit2"]);
dish("jam", "Strawberry jam", "d-pot", ["fruit2", "sweet1"]);
dish("jamtoast", "Bread and jam", "hand", ["bread", "jam"]);
dish("grilledcorn", "Grilled corn", "d-grill", ["corn2"]);
dish("chowder", "Corn chowder", "d-pot", ["corn2", "milk2"]);
dish("smoothie", "Strawberry smoothie", "d-blender", ["fruit2", "milk1"]);
dish("milkshake", "Banana milkshake", "d-blender", ["fruit4", "milk2"]);
dish("lemonade", "Lemonade", "d-blender", ["fruit3", "sweet1"]);
dish("cooler", "Pineapple cooler", "d-blender", ["fruit5", "fruit1"]);
dish("cream", "Whipped cream", "d-blender", ["milk2", "sweet1"], false);
dish("popcorn", "Popcorn", "d-popper", ["corn1"]);
dish("butterpopcorn", "Butter popcorn", "hand", ["popcorn", "milk3"]);
dish("caramelpopcorn", "Caramel popcorn", "hand", ["popcorn", "caramel"]);

// Freezer
dish("vanilla", "Vanilla ice cream", "d-freezer", ["milk2", "sweet2"]);
dish("chocice", "Chocolate ice cream", "d-freezer", ["milk2", "sweet4"]);
dish("sorbet", "Strawberry sorbet", "d-freezer", ["fruit2", "sweet2"]);
dish("icedcoffee", "Iced coffee", "d-freezer", ["latte"]);
dish("icedtea", "Iced lemon tea", "d-freezer", ["tea3", "fruit3"]);
dish("sundae", "Sundae", "hand", ["vanilla", "cream"]);
dish("bananasplit", "Banana split", "hand", ["vanilla", "fruit4"]);

// ---------------------------------------------------------------------------
// Regulars' secret dishes. SPOILERS BELOW.
//
// The player sees only the name and picture of the finished dish and works out
// two steps by experiment. The first makes something new; the second always
// includes it. Once solved, both are ordinary recipes.
// ---------------------------------------------------------------------------

export interface Regular {
  name: string;
  dish: string;
  steps: [Recipe, Recipe];
}
export const REGULARS: Regular[] = [];

function regular(name: string, dishId: string, dishName: string, [prep, via1, in1]: [string, string, string[]], [via2, in2]: [string, string[]]) {
  const person = REGULARS.length;
  const first = `${dishId}-prep`;
  dish(first, prep, via1, in1, false);
  dish(dishId, dishName, via2, [first, ...in2]);
  ITEMS[first].secret = { person, step: 0 };
  ITEMS[dishId].secret = { person, step: 1 };
  REGULARS.push({ name, dish: dishId, steps: [RECIPES[RECIPES.length - 2], RECIPES[RECIPES.length - 1]] });
}

// In the order of the faces in ../art/people.ts.
regular("Rosie", "bakedcod", "Baked cod with carrots", ["Glazed carrots", "d-pan", ["root3", "milk3", "sweet3"]], ["d-oven", ["fish3", "root2"]]);
regular("Amara", "tealoaf", "Golden tea loaf", ["Sweet tea", "hand", ["tea3", "sweet2"]], ["d-oven", ["flour2", "egg2"]]);
regular("Theo", "wakeup", "Wake-up muffins", ["Coffee chocolate", "hand", ["espresso", "sweet4"]], ["d-oven", ["flour2", "milk1"]]);
regular("Margaret", "oniontart", "Cheese and onion tart", ["Golden onions", "d-pan", ["root2", "milk3"]], ["d-oven", ["flour2", "milk4"]]);
regular("Leila", "stuffedpeppers", "Stuffed peppers", ["Savoury filling", "d-pan", ["root2", "salad4"]], ["d-oven", ["salad5", "milk4"]]);
regular("Marcus", "steaksandwich", "Steakhouse sandwich", ["Sticky onions", "d-pan", ["root2", "sweet3"]], ["d-board", ["bread", "steak"]]);
regular("Walter", "cottagepie", "Cottage pie", ["Buttery mash", "d-pot", ["root4", "milk3", "milk1"]], ["d-oven", ["meat3", "root3"]]);
regular("Sofia", "seafoodpasta", "Fisherman's pasta", ["Seafood sauce", "d-pan", ["fish2", "salad4", "milk3"]], ["d-pot", ["pasta", "fish1"]]);
regular("Desmond", "pumpkinloaf", "Pumpkin loaf", ["Sweet pumpkin", "d-pot", ["root5", "sweet2"]], ["d-oven", ["flour2", "milk3"]]);
regular("Freya", "cheesecake", "Strawberry cheesecake", ["Biscuit base", "d-board", ["cookie", "milk3"]], ["d-freezer", ["milk4", "jam"]]);
regular("Diego", "tacos", "Crispy beef tacos", ["Corn tortillas", "d-board", ["corn1", "flour2"]], ["d-fryer", ["patty", "salad4"]]);
regular("Nia", "teasalmon", "Tea-smoked salmon", ["Smoking mix", "hand", ["tea1", "sweet1"]], ["d-oven", ["fish4", "salad3"]]);
regular("Dorothy", "breadpudding", "Bread and butter pudding", ["Buttered bread", "hand", ["bread", "milk3"]], ["d-oven", ["egg2", "sweet1"]]);
regular("Hassan", "shakshuka", "Shakshuka", ["Pepper sauce", "d-pan", ["salad4", "salad5"]], ["d-pan", ["egg3", "bread"]]);
regular("Priya", "crepes", "Banana crêpes", ["Lacy crêpes", "d-pan", ["flour2", "milk2"]], ["d-pan", ["fruit4", "caramel"]]);
regular("Callum", "sausagerolls", "Sausage rolls", ["Unbaked sausage rolls", "hand", ["meat2", "flour4"]], ["d-oven", ["egg1", "root2"]]);

// ---------------------------------------------------------------------------
// Recipes won in board puzzles, one for each level. See puzzles.ts.
// ---------------------------------------------------------------------------

export const PUZZLE_DISHES: Record<number, string> = {};
function prize(level: number, id: string, name: string, via: string, inputs: string[]) {
  dish(id, name, via, inputs);
  ITEMS[id].puzzle = level;
  PUZZLE_DISHES[level] = id;
}
prize(2, "syrupbiscuits", "Syrup biscuits", "d-oven", ["flour2", "sweet3"]);
prize(3, "shortbread", "Shortbread", "d-oven", ["flour2", "milk3", "sweet2"]);
prize(4, "croque", "Croque madame", "hand", ["grilledcheese", "friedegg"]);
prize(5, "loadedpotato", "Loaded potato", "hand", ["bakedpotato", "milk4"]);
prize(6, "caprese", "Caprese salad", "d-board", ["salad4", "milk4"]);
prize(7, "onionsoup", "French onion soup", "d-pot", ["root2", "bread", "milk4"]);
prize(8, "lasagne", "Lasagne", "d-oven", ["pasta", "salad4", "milk4"]);
prize(9, "carbonara", "Carbonara", "d-pot", ["pasta", "meat2", "egg3"]);
prize(10, "surfturf", "Surf and turf", "hand", ["steak", "grilledlobster"]);
prize(11, "fishpie", "Fish pie", "d-oven", ["fish3", "milk3", "flour2", "root3"]);
prize(12, "toffeedoughnut", "Toffee doughnut", "hand", ["doughnut", "caramel"]);
prize(13, "baconburger", "Bacon cheeseburger", "hand", ["cheeseburger", "crispybacon"]);
prize(14, "lemontart", "Lemon tart", "d-oven", ["fruit3", "flour2", "egg3", "milk3"]);
prize(15, "tropical", "Tropical smoothie", "d-blender", ["fruit5", "fruit4"]);
prize(16, "chocpopcorn", "Chocolate popcorn", "hand", ["popcorn", "sweet5"]);
prize(17, "fritters", "Corn fritters", "d-fryer", ["corn3", "flour3", "egg3"]);
prize(18, "lemonripple", "Lemon ripple ice cream", "d-freezer", ["fruit3", "sweet3", "milk2"]);
prize(19, "alaska", "Baked Alaska", "d-oven", ["cake", "vanilla"]);
prize(20, "browniesundae", "Grand chocolate sundae", "hand", ["sundae", "choccake"]);

// ---------------------------------------------------------------------------
// Derived facts
// ---------------------------------------------------------------------------

export const RECIPE_FOR: Record<string, Recipe> = Object.fromEntries(RECIPES.map(r => [r.out, r]));
const levelOf: Record<string, number> = {};
for (const g of GENS) levelOf[g.id] = g.level;
for (const d of DEVICES) levelOf[d.id] = d.level;

/** Player level at which an item can first be made. */
export function unlockLevel(id: string): number {
  if (levelOf[id] !== undefined) return levelOf[id];
  const def = ITEMS[id];
  if (def.chain) return (levelOf[id] = levelOf[CHAINS[def.chain].gen]);
  const r = RECIPE_FOR[id];
  return (levelOf[id] = Math.max(r.via === "hand" ? 1 : levelOf[r.via], ...r.inputs.map(unlockLevel)));
}

const effortOf: Record<string, number> = {};
/** Roughly how many taps and steps an item takes from scratch. Drives rewards and order difficulty. */
export function effort(id: string): number {
  if (effortOf[id] !== undefined) return effortOf[id];
  const def = ITEMS[id];
  if (def.kind !== "food") return 0;
  if (def.chain) return (effortOf[id] = 2 ** (def.tier! - 1));
  return (effortOf[id] = 1 + RECIPE_FOR[id].inputs.reduce((n, i) => n + effort(i), 0));
}

/** What two of these merge into, if anything. */
export function nextInChain(id: string): string | null {
  const def = ITEMS[id];
  return def?.chain ? CHAINS[def.chain].items[def.tier!] ?? null : null;
}

/** Says whether a recipe is known: everything is, except secret dishes not worked out yet. */
export type Knows = (id: string) => boolean;

export function handRecipe(a: string, b: string, knows: Knows): Recipe | null {
  return RECIPES.find(r => r.via === "hand" && ((r.inputs[0] === a && r.inputs[1] === b) || (r.inputs[0] === b && r.inputs[1] === a)) && knows(r.out)) ?? null;
}

/** Known recipes on this device that these contents could still become. */
export function deviceMatches(device: string, contents: string[], knows: Knows): Recipe[] {
  return RECIPES.filter(r => r.via === device && contents.every(c => r.inputs.includes(c)) && new Set(contents).size === contents.length && knows(r.out));
}

export function usedIn(id: string, knows: Knows): Recipe[] {
  return RECIPES.filter(r => r.inputs.includes(id) && knows(r.out));
}

/** Close relatives: steps of one merge chain, or a food and something made directly from it. */
export function related(a: string, b: string): boolean {
  const chain = ITEMS[a].chain;
  return (!!chain && chain === ITEMS[b].chain) || !!RECIPE_FOR[a]?.inputs.includes(b) || !!RECIPE_FOR[b]?.inputs.includes(a);
}

export const FOODS = Object.values(ITEMS).filter(i => i.kind === "food");
export const MAX_UNLOCK = 18;
