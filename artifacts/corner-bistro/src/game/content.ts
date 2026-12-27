// Everything there is to grow, cook and serve. The rules live in engine.ts, the drawings in ../art.

import { COFFEES, SYRUPS, coffeeId } from "./coffee.ts";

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
  /** Shown together in the recipe book, rather than under how it is made. */
  shelf?: "coffee";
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
  /** Device id; "hand" for dropping one item onto another; "empty" for pouring it out; or a bowl, which is used up. */
  via: string;
  inputs: string[];
  /** Another way to a dish that has a recipe already, such as putting the milk in last. */
  alt?: boolean;
}

export const ITEMS: Record<string, ItemDef> = {};
export const CHAINS: Record<string, ChainDef> = {};
export const RECIPES: Recipe[] = [];

export const GENS: GenDef[] = [
  { id: "g-coffee", name: "Drinks cart", level: 1, chains: ["bean", "tea", "milk"] },
  { id: "g-pantry", name: "Pantry", level: 2, chains: ["flour", "sweet"] },
  { id: "g-cooler", name: "Meat cooler", level: 3, chains: ["egg", "meat", "chick"] },
  { id: "g-veg", name: "Vegetable crate", level: 5, chains: ["salad", "root"] },
  { id: "g-syrup", name: "Syrup bar", level: 8, chains: ["syr", "ice"] },
  { id: "g-fish", name: "Fishmonger", level: 9, chains: ["fish"] },
  { id: "g-fruit", name: "Farm stall", level: 14, chains: ["fruit", "corn"] },
  { id: "g-market", name: "Spice market", level: 19, chains: ["rice", "spice"] },
  { id: "g-garden", name: "Kitchen garden", level: 25, chains: ["green", "mush"] },
  { id: "g-island", name: "Island cart", level: 31, chains: ["trop", "nut"] },
  { id: "g-deli", name: "Deli counter", level: 46, chains: ["cured", "fine"] },
];

export const DEVICES: DeviceDef[] = [
  { id: "d-coffee", name: "Coffee machine", level: 1, verb: "Brew" },
  { id: "d-oven", name: "Oven", level: 2, verb: "Bake" },
  { id: "d-pan", name: "Frying pan", level: 4, verb: "Fry" },
  { id: "d-board", name: "Chopping board", level: 6, verb: "Chop" },
  { id: "d-pot", name: "Soup pot", level: 7, verb: "Simmer" },
  { id: "d-grill", name: "Grill", level: 10, verb: "Grill" },
  { id: "d-chef", name: "Chef's counter", level: 11, verb: "Assemble" },
  { id: "d-fryer", name: "Deep fryer", level: 12, verb: "Deep-fry" },
  { id: "d-blender", name: "Blender", level: 15, verb: "Blend" },
  { id: "d-popper", name: "Popcorn popper", level: 16, verb: "Pop" },
  { id: "d-freezer", name: "Ice cream freezer", level: 18, verb: "Freeze" },
  { id: "d-wok", name: "Wok", level: 20, verb: "Stir-fry" },
  { id: "d-steamer", name: "Bamboo steamer", level: 23, verb: "Steam" },
  { id: "d-waffle", name: "Waffle iron", level: 28, verb: "Press" },
  { id: "d-clay", name: "Clay oven", level: 34, verb: "Roast" },
  { id: "d-smoker", name: "Smoker", level: 42, verb: "Smoke" },
  { id: "d-slow", name: "Slow cooker", level: 52, verb: "Slow-cook" },
];

for (const g of GENS) ITEMS[g.id] = { id: g.id, name: g.name, kind: "gen", serve: false };
for (const d of DEVICES) ITEMS[d.id] = { id: d.id, name: d.name, kind: "device", serve: false };

function chain(id: string, name: string, names: string[], serveTiers: number[]) {
  const gen = GENS.find(g => g.chains.includes(id))?.id;
  CHAINS[id] = { id, name, gen, items: names.map((_, i) => `${id}${i + 1}`) };
  names.forEach((n, i) => {
    ITEMS[`${id}${i + 1}`] = { id: `${id}${i + 1}`, name: n, kind: "food", chain: id, tier: i + 1, serve: serveTiers.includes(i + 1) };
  });
}

chain("bean", "Coffee", ["Coffee bean", "Handful of beans", "Ground coffee", "Decaf tin"], [4]);
chain("tea", "Tea", ["Tea leaf", "Tea bag", "Cup of tea", "Teapot", "Afternoon tea"], [3, 4, 5]);
chain("flour", "Flour", ["Wheat", "Flour"], []);
chain("sweet", "Sweet", ["Sugar cube", "Sugar bowl", "Golden syrup", "Chocolate bar", "Box of chocolates"], [4, 5]);
chain("milk", "Dairy", ["Bottle of milk", "Milk jug", "Butter", "Cheese", "Cheese wheel"], [1, 5]);
chain("egg", "Eggs", ["Egg", "Two eggs", "Box of eggs", "Egg basket"], [4]);
chain("salad", "Salad", ["Lettuce leaf", "Lettuce", "Cucumber", "Tomato", "Sweet pepper"], []);
chain("root", "Roots", ["Radish", "Onion", "Carrot", "Potato", "Pumpkin"], []);
chain("meat", "Meat", ["Bacon rasher", "Sausage", "Raw patty", "Raw steak"], []);
chain("chick", "Chicken", ["Chicken wing", "Drumstick", "Chicken breast", "Whole chicken"], []);
chain("syr", "Coffee syrups", ["Vanilla syrup", "Caramel syrup", "Hazelnut syrup", "Peppermint syrup"], []);
chain("ice", "Ice", ["Ice cube", "Glass of ice", "Crushed ice"], []);
chain("cured", "Cured meat", ["Ham", "Salami", "Chorizo"], []);
chain("fine", "Fine cheese", ["Mozzarella", "Blue cheese", "Brie", "Parmesan"], []);
chain("fish", "Seafood", ["Prawn", "Mussel", "White fish", "Salmon", "Lobster"], []);
chain("fruit", "Fruit", ["Cherries", "Strawberry", "Lemon", "Banana", "Pineapple"], [5]);
chain("corn", "Corn", ["Corn kernels", "Corn on the cob", "Corn basket"], [3]);
chain("rice", "Rice and noodles", ["Grains of rice", "Cup of rice", "Sack of rice", "Rice noodles"], []);
chain("spice", "Spices", ["Chilli", "Ginger", "Garlic", "Spice blend"], []);
chain("green", "Greens", ["Basil", "Mint", "Spinach", "Broccoli", "Avocado"], []);
chain("mush", "Mushrooms", ["Button mushroom", "Brown mushrooms", "Flat mushroom", "Truffle"], []);
chain("trop", "Island fruit", ["Lime", "Orange", "Mango", "Coconut", "Fruit hamper"], [5]);
chain("nut", "Nuts and honey", ["Almonds", "Walnuts", "Peanut butter", "Honey pot"], []);
chain("glass", "Bottles and bowls", ["Empty bottle", "Mixing bowl", "Cake stand"], []);
ITEMS.milk5.from = 3;

/** Dough: empty two bottles of milk, merge them into a bowl, and mix flour, milk and an egg in it. */
export const DOUGH_LEVEL = 3;
for (const id of CHAINS.glass.items) Object.assign(ITEMS[id], { tool: true, from: DOUGH_LEVEL });
RECIPES.push({ out: "glass1", via: "empty", inputs: ["milk1"] });
/** Two bowls make a cake stand. Like a bowl it is filled on the board, and goes out with the cake. */
export const STAND_LEVEL = 6;
ITEMS.glass3.from = STAND_LEVEL;

/** Dishes added while this is set go on the menu at that level. */
let from = 0;

/** A dish and how to make it. `serve: false` marks steps nobody would order on their own. */
function dish(id: string, name: string, via: string, inputs: string[], serve = true, others: string[][] = []) {
  ITEMS[id] = { id, name, kind: "food", serve, ...(from ? { from } : {}) };
  RECIPES.push({ out: id, via, inputs });
  for (const o of others) RECIPES.push({ out: id, via, inputs: o, alt: true });
}

/** A fancy cake: its parts go on a cake stand, in any order. */
const onStand = (id: string, name: string, inputs: string[]) => dish(id, name, "glass3", inputs);

// Coffee bar. Milk, syrup and ice go into any coffee in any order, so most have more than one recipe.
dish("espresso", "Espresso", "d-coffee", ["bean3"]);
dish("hotchoc", "Hot chocolate", "d-coffee", ["sweet4", "milk1"]);
from = 2;
dish("double", "Double espresso", "hand", ["espresso", "espresso"]);
from = 4;
dish("decaf", "Decaf coffee", "d-coffee", ["bean4"]);
from = 5;
dish("xlcoffee", "XL coffee", "hand", ["double", "double"]);
from = 0;
for (const c of COFFEES) {
  const ways = [
    ...(c.ice ? [[coffeeId(c.size, c.milk, c.syrup, false), "ice2"]] : []),
    ...(c.syrup ? [[coffeeId(c.size, c.milk, undefined, c.ice), `syr${SYRUPS.indexOf(c.syrup) + 1}`]] : []),
    ...(c.milk ? [[coffeeId(c.size, false, c.syrup, c.ice), "milk1"]] : []),
  ];
  if (ways.length) dish(c.id, c.name, "hand", ways[0], true, ways.slice(1));
  Object.assign(ITEMS[c.id], { from: c.level, shelf: "coffee" });
}
/** Other drinks from the coffee machine and the tea tin. */
function drink(level: number, id: string, name: string, via: string, inputs: string[], ...others: string[][]) {
  dish(id, name, via, inputs, true, others);
  Object.assign(ITEMS[id], { from: level, shelf: "coffee" });
}
for (const id of ["double", "hotchoc"]) ITEMS[id].shelf = "coffee";
drink(1, "cappuccino", "Cappuccino", "hand", ["espresso", "milk2"]);
drink(2, "mocha", "Mocha", "hand", ["latte", "sweet4"]);
drink(3, "flatwhite", "Flat white", "hand", ["double", "milk1"]);
drink(3, "milktea", "Milk tea", "hand", ["tea3", "milk1"]);
drink(5, "decafcapp", "Decaf cappuccino", "hand", ["decaf", "milk2"]);
drink(7, "xlcapp", "XL cappuccino", "hand", ["xlcoffee", "milk2"]);
drink(7, "decafmocha", "Decaf mocha", "hand", ["decaf-latte", "sweet4"]);
drink(8, "vanillamilktea", "Vanilla milk tea", "hand", ["milktea", "syr1"]);
drink(8, "icedmocha", "Iced mocha", "hand", ["mocha", "ice2"], ["icedlatte", "sweet4"]);
drink(9, "icedchoc", "Iced chocolate", "hand", ["hotchoc", "ice2"]);
drink(10, "iceddouble", "Iced double espresso", "hand", ["double", "ice2"]);
drink(10, "icedmilktea", "Iced milk tea", "hand", ["milktea", "ice2"]);
drink(12, "xlmocha", "XL mocha", "hand", ["xl-latte", "sweet4"]);
drink(14, "caramelmilktea", "Caramel milk tea", "hand", ["milktea", "syr2"]);
drink(15, "vienna", "Vienna coffee", "hand", ["espresso", "cream"]);
drink(15, "frappe", "Coffee frappé", "d-blender", ["latte", "ice3"]);
drink(16, "creamchoc", "Hot chocolate with cream", "hand", ["hotchoc", "cream"]);
drink(16, "vanillafrappe", "Vanilla frappé", "d-blender", ["single-latte-vanilla", "ice3"]);
drink(17, "caramelfrappe", "Caramel frappé", "d-blender", ["single-latte-caramel", "ice3"]);
drink(17, "hazelmocha", "Hazelnut mocha", "hand", ["mocha", "syr3"], ["single-latte-hazelnut", "sweet4"]);
drink(18, "affogato", "Affogato", "hand", ["vanilla", "espresso"]);
drink(18, "mochafrappe", "Mocha frappé", "d-blender", ["mocha", "ice3"]);
drink(19, "hazelchoc", "Hazelnut hot chocolate", "hand", ["hotchoc", "syr3"]);
drink(19, "caramelcream", "Caramel cream latte", "hand", ["single-latte-caramel", "cream"]);
drink(20, "chocaffogato", "Chocolate affogato", "hand", ["chocice", "espresso"]);
drink(20, "hazelfrappe", "Hazelnut frappé", "d-blender", ["single-latte-hazelnut", "ice3"]);
drink(21, "gingerlatte", "Ginger latte", "hand", ["latte", "spice2"]);
drink(22, "spicedlatte", "Spiced latte", "hand", ["latte", "spice4"]);
drink(23, "mintmocha", "Peppermint mocha", "hand", ["mocha", "syr4"], ["single-latte-peppermint", "sweet4"]);
drink(24, "minthotchoc", "Peppermint hot chocolate", "hand", ["hotchoc", "syr4"]);
drink(26, "pumpkinlatte", "Pumpkin spice latte", "hand", ["spicedlatte", "root5"]);
drink(27, "mintfrappe", "Peppermint mocha frappé", "d-blender", ["mintmocha", "ice3"]);
drink(31, "honeylatte", "Honey latte", "hand", ["latte", "nut4"]);
drink(32, "coconutlatte", "Iced coconut latte", "hand", ["icedlatte", "trop4"]);
drink(33, "orangemocha", "Orange mocha", "hand", ["mocha", "trop2"]);
drink(34, "almondlatte", "Almond latte", "hand", ["latte", "nut1"]);

// Bakery. In the oven dough always goes with something, so that it never starts baking too soon.
dish("dough", "Dough", "glass2", ["flour2", "milk1", "egg1"], false);
dish("pastry", "Pastry", "hand", ["dough", "milk3"], false);
dish("bread", "Crusty bread", "d-oven", ["dough", "flour1"]);
dish("croissant", "Croissant", "d-oven", ["pastry", "egg1"]);
dish("choccroissant", "Chocolate croissant", "hand", ["croissant", "sweet4"]);
dish("cookie", "Cookies", "d-oven", ["flour2", "sweet1"]);
dish("muffin", "Muffin", "d-oven", ["flour2", "egg1"]);
dish("cake", "Sponge cake", "d-oven", ["dough", "sweet2"]);
dish("choccake", "Chocolate cake", "d-oven", ["dough", "sweet4"]);
dish("rolls", "Glazed rolls", "hand", ["dough", "egg1"], false);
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
dish("pizzabase", "Pizza base", "hand", ["dough", "salad4"], false);
dish("pizza", "Pizza", "d-oven", ["pizzabase", "milk4"]);
dish("deli", "Deli sandwich", "hand", ["cheesesandwich", "salad4"]);
dish("gardensalad", "Garden salad", "d-board", ["salad2", "salad4"]);
dish("greeksalad", "Greek salad", "d-board", ["salad3", "salad5", "milk4"]);
dish("pasta", "Fresh pasta", "d-board", ["flour2", "egg1"], false);
dish("bagel", "Onion bagel", "d-oven", ["dough", "root2"]);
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
ITEMS.fullbreakfast.from = 6;
dish("salmonbagel", "Salmon bagel", "hand", ["bagel", "fish4"]);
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
ITEMS.hotdog.from = 7;

// Fryer
dish("fries", "Fries", "d-fryer", ["rawfries"]);
dish("rings", "Onion rings", "d-fryer", ["rawrings"]);
dish("batteredfish", "Battered fish", "d-fryer", ["fish3", "flour2"]);
dish("fishchips", "Fish and chips", "hand", ["batteredfish", "fries"]);
dish("steakfrites", "Steak frites", "hand", ["steak", "fries"]);
dish("doughnut", "Doughnut", "d-fryer", ["dough", "sweet1"]);
dish("chocdoughnut", "Chocolate doughnut", "hand", ["doughnut", "sweet4"]);

// Fruit and corn
dish("berrypancakes", "Berry pancakes", "hand", ["pancakes", "fruit2"]);
dish("fruitsalad", "Fruit salad", "d-board", ["fruit2", "fruit4"]);
dish("rawpie", "Unbaked pie", "hand", ["pastry", "fruit1"], false);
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
dish("icedtea", "Iced lemon tea", "d-freezer", ["tea3", "fruit3"]);
dish("sundae", "Sundae", "hand", ["vanilla", "cream"]);
dish("bananasplit", "Banana split", "hand", ["vanilla", "fruit4"]);

// ---------------------------------------------------------------------------
// By level: something new on the menu at every one
// ---------------------------------------------------------------------------

from = 8;
dish("bruschetta", "Bruschetta", "hand", ["bread", "salad4"]);
dish("potatosoup", "Potato soup", "d-pot", ["root4", "milk2"]);
dish("carrotcake", "Carrot cake", "d-oven", ["dough", "root3"]);
from = 11;
dish("meatballs", "Pasta and meatballs", "d-pot", ["pasta", "meat3"]);
dish("fishcakes", "Fishcakes", "d-pan", ["fish3", "root4"]);
dish("club", "Club sandwich", "hand", ["deli", "crispybacon"]);
from = 13;
dish("cheesyfries", "Cheesy fries", "hand", ["fries", "milk4"]);
dish("scampi", "Fried prawns", "d-fryer", ["fish1", "flour2"]);
dish("churros", "Churros", "d-fryer", ["flour2", "sweet2"]);
from = 17;
dish("strawberrytart", "Strawberry tart", "d-oven", ["fruit2", "pastry", "milk2"]);
dish("bananabread", "Banana bread", "d-oven", ["dough", "fruit4"]);
dish("pineapplepizza", "Pineapple pizza", "hand", ["pizza", "fruit5"]);

from = 19;
dish("ricebowl", "Bowl of rice", "d-pot", ["rice3"]);
dish("salmonbowl", "Salmon rice bowl", "hand", ["ricebowl", "fish4"]);
dish("ricepudding", "Rice pudding", "d-pot", ["rice2", "milk1", "sweet1"]);
dish("garlicbread", "Garlic bread", "d-grill", ["bread", "spice3"]);
from = 20;
dish("friedrice", "Egg fried rice", "d-wok", ["ricebowl", "egg1"]);
dish("noodles", "Stir-fried noodles", "d-wok", ["rice4", "salad5"]);
dish("chilliprawns", "Chilli prawns", "d-wok", ["fish1", "spice1"]);
from = 21;
dish("gingertea", "Ginger tea", "hand", ["tea3", "spice2"]);
dish("gingerbread", "Gingerbread", "d-oven", ["flour2", "spice2", "sweet2"]);
dish("curry", "Vegetable curry", "d-pot", ["spice4", "root3", "root4"]);
from = 22;
dish("curryrice", "Curry and rice", "hand", ["curry", "ricebowl"]);
dish("beefnoodles", "Beef noodles", "d-wok", ["rice4", "meat4"]);
dish("noodlesoup", "Noodle soup", "d-pot", ["rice4", "egg2", "spice2"]);
from = 23;
dish("rawdumplings", "Raw dumplings", "hand", ["flour2", "meat2"], false);
dish("dumplings", "Steamed dumplings", "d-steamer", ["rawdumplings"]);
dish("gingerfish", "Steamed ginger fish", "d-steamer", ["fish3", "spice2"]);
dish("steambuns", "Steamed buns", "d-steamer", ["dough", "sweet1"]);
from = 24;
dish("sweetsour", "Sweet and sour prawns", "d-wok", ["fish1", "fruit5", "sweet1"]);
dish("prawnparcels", "Prawn parcels", "d-steamer", ["flour2", "fish1"]);
dish("custard", "Little custards", "d-steamer", ["egg3", "milk1"]);
from = 25;
dish("mushsoup", "Mushroom soup", "d-pot", ["mush2", "milk2"]);
dish("garlicmush", "Garlic mushrooms", "d-pan", ["mush1", "spice3"]);
dish("avotoast", "Avocado toast", "hand", ["bread", "green5"]);
dish("minttea", "Mint tea", "hand", ["tea3", "green2"]);
from = 26;
dish("pesto", "Pesto", "d-blender", ["green1", "milk4"], false);
dish("pestopasta", "Pesto pasta", "d-pot", ["pasta", "pesto"]);
dish("mushomelette", "Mushroom omelette", "d-pan", ["egg2", "mush2"]);
dish("spinachpie", "Spinach pie", "d-oven", ["pastry", "green3", "milk4"]);
from = 27;
dish("risotto", "Mushroom risotto", "d-pot", ["rice2", "mush2", "milk3"]);
dish("guacamole", "Guacamole", "d-board", ["green5", "salad4"]);
dish("tortillachips", "Tortilla chips", "d-fryer", ["corn2", "flour2"]);
dish("nachos", "Nachos", "hand", ["tortillachips", "guacamole"]);
dish("garlicgreens", "Garlic broccoli", "d-wok", ["green4", "spice3"]);
from = 28;
dish("waffles", "Waffles", "d-waffle", ["flour2", "egg2", "milk1"]);
dish("berrywaffles", "Strawberry waffles", "hand", ["waffles", "fruit2"]);
dish("panini", "Toasted panini", "d-waffle", ["deli"]);
dish("hashbrown", "Hash browns", "d-waffle", ["root4", "egg1"]);
from = 29;
dish("grilledmush", "Grilled mushroom", "d-grill", ["mush3"]);
dish("mushburger", "Mushroom burger", "hand", ["buns", "grilledmush"]);
dish("mintchoc", "Mint chocolate ice cream", "hand", ["chocice", "green2"]);
dish("icewaffles", "Ice cream waffles", "hand", ["waffles", "vanilla"]);
from = 30;
dish("trufflepasta", "Truffle pasta", "d-pot", ["pasta", "mush4"]);
dish("springrolls", "Spring rolls", "d-fryer", ["rice2", "root3", "salad2"]);
dish("greensmoothie", "Green smoothie", "d-blender", ["green3", "fruit4"]);
from = 31;
dish("orangejuice", "Orange juice", "d-blender", ["trop2"]);
dish("limecooler", "Lime and mint cooler", "d-blender", ["trop1", "green2"]);
dish("nuttoast", "Peanut butter toast", "hand", ["bread", "nut3"]);
dish("almondbiscuits", "Almond biscuits", "d-oven", ["flour2", "nut1"]);
from = 32;
dish("mangolassi", "Mango lassi", "d-blender", ["trop3", "milk1"]);
dish("padthai", "Pad Thai", "d-wok", ["rice4", "nut3", "trop1"]);
dish("honeycake", "Honey cake", "d-oven", ["dough", "nut4"]);
from = 33;
dish("stickyrice", "Mango sticky rice", "d-steamer", ["rice2", "trop3"]);
dish("granola", "Honey granola", "d-oven", ["corn1", "nut2", "nut4"]);
dish("coconutcurry", "Coconut prawn curry", "d-pot", ["spice4", "trop4", "fish1"]);
dish("limepie", "Frozen lime pie", "d-freezer", ["cookie", "trop1", "milk2"]);
from = 34;
dish("naan", "Naan bread", "d-clay", ["dough"]);
dish("spicedsalmon", "Spiced salmon", "d-clay", ["fish4", "spice4"]);
dish("mushpizza", "Mushroom pizza", "d-clay", ["pizzabase", "milk4", "mush2"]);
from = 35;
dish("garlicnaan", "Garlic naan", "hand", ["naan", "spice3"]);
dish("currynaan", "Curry and naan", "hand", ["curry", "naan"]);
dish("honeypumpkin", "Honey roast pumpkin", "d-clay", ["root5", "nut4"]);
dish("kebabs", "Spiced beef kebabs", "d-clay", ["meat4", "spice1", "salad5"]);
from = 36;
dish("baklava", "Baklava", "d-clay", ["pastry", "nut2", "nut4"]);
dish("coconutcake", "Coconut cake", "hand", ["cake", "trop4"]);
dish("orangecake", "Orange cake", "d-oven", ["dough", "trop2"]);
from = 37;
dish("lobsterroll", "Lobster roll", "hand", ["grilledlobster", "buns"]);
dish("mangosorbet", "Mango sorbet", "d-freezer", ["trop3", "sweet2"]);
dish("almondcroissant", "Almond croissant", "hand", ["croissant", "nut1"]);
from = 38;
dish("trufflefries", "Truffle fries", "hand", ["fries", "mush4"]);
dish("coconutprawns", "Coconut prawns", "d-fryer", ["fish1", "trop4"]);
dish("brownies", "Walnut brownies", "d-oven", ["flour2", "nut2", "sweet4"]);
from = 39;
dish("avosushi", "Avocado sushi", "d-board", ["rice3", "green5"]);
dish("honeywaffles", "Honey waffles", "hand", ["waffles", "nut4"]);
dish("coconutcooler", "Pineapple coconut cooler", "d-blender", ["fruit5", "trop4"]);
from = 40;
dish("seafoodplatter", "Seafood platter", "hand", ["grilledlobster", "garlicprawns"]);
onStand("celebrationcake", "Celebration cake", ["strawberrycake", "sweet5"]);
dish("trufflesteak", "Truffle steak", "hand", ["steak", "mush4"]);
from = 0;

// ---------------------------------------------------------------------------
// Dishes made in stages: cook each part, then put them together on the chef's counter
// ---------------------------------------------------------------------------

/** Put together on the chef's counter, which takes the parts in any order. */
const build = (id: string, name: string, inputs: string[]) => dish(id, name, "d-chef", inputs);

from = 5;
dish("breakfastroll", "Bacon and egg roll", "hand", ["buns", "baconeggs"]);
from = 6;
onStand("choccheesecake", "Chocolate cheesecake", ["cookie", "milk4", "sweet4"]);
dish("bacsalad", "Bacon and egg salad", "hand", ["gardensalad", "baconeggs"]);
from = 7;
dish("pastabake", "Sausage pasta bake", "d-oven", ["mac", "sausages", "salad4"]);
from = 8;
dish("pasty", "Farmhouse pasty", "d-oven", ["pastry", "meat3", "root2"]);
from = 9;
onStand("vanillacheesecake", "Vanilla cheesecake", ["cookie", "milk4", "syr1"]);
dish("fishchowder", "Seafood chowder", "d-pot", ["fish2", "fish3", "milk1", "root4"]);
from = 10;
dish("grilledchicken", "Grilled chicken", "d-grill", ["chick3"]);
dish("wings", "Sticky wings", "d-grill", ["chick1", "sweet3"]);
dish("roastchicken", "Roast chicken", "d-oven", ["chick4", "root3"]);
from = 11;
build("chickenbacon", "Chicken and bacon sandwich", ["buns", "grilledchicken", "crispybacon", "milk4", "salad4"]);
build("blt", "BLT sandwich", ["bread", "crispybacon", "salad2", "salad4"]);
from = 12;
build("coffeetray", "Coffee tasting tray", ["espresso", "cappuccino", "icedlatte"]);
dish("friedchicken", "Fried chicken", "d-fryer", ["chick2", "flour2"]);
build("chickenchips", "Chicken and chips", ["friedchicken", "fries"]);
from = 13;
dish("coatedchicken", "Coated chicken", "hand", ["chick3", "flour2"], false);
dish("crispychicken", "Crispy chicken", "d-fryer", ["coatedchicken"]);
build("chickenburger", "Crispy chicken burger", ["buns", "crispychicken", "salad2"]);
dish("bbqsauce", "Barbecue sauce", "d-pot", ["salad4", "sweet3"], false);
build("bbqburger", "Barbecue burger", ["buns", "patty", "bbqsauce", "rings"]);
from = 14;
dish("stock", "Chicken stock", "d-pot", ["chick1", "root3"], false);
dish("chickensoup", "Chicken and corn soup", "d-pot", ["stock", "corn2", "chick3"]);
build("grandpancakes", "Grand pancake stack", ["pancakes", "fruit2", "fruit4", "sweet3"]);
dish("meringue", "Meringue", "d-oven", ["egg3", "sweet2"]);
from = 15;
dish("mayo", "Mayonnaise", "d-blender", ["egg1", "fruit3"], false);
onStand("victoria", "Victoria sponge", ["cake", "jam", "cream"]);
onStand("lemoncheesecake", "Lemon cheesecake", ["cookie", "milk4", "fruit3"]);
build("prawnroll", "Prawn roll", ["buns", "garlicprawns", "mayo", "salad2"]);
build("fishburger", "Fish burger", ["buns", "batteredfish", "mayo"]);
from = 16;
dish("cheesesauce", "Cheese sauce", "d-pot", ["milk4", "milk1"], false);
build("loadedfries", "Loaded fries", ["fries", "cheesesauce", "crispybacon"]);
build("breakfasttray", "Breakfast tray", ["croissant", "latte", "jam"]);
build("pavlova", "Strawberry pavlova", ["meringue", "cream", "fruit2"]);
from = 17;
dish("baguette", "Baguette", "d-oven", ["dough", "milk1"]);
dish("tomsauce", "Tomato sauce", "d-pot", ["salad4", "milk3"], false);
dish("panmeatballs", "Fried meatballs", "d-pan", ["meat3", "egg2"], false);
build("meatballsub", "Meatball baguette", ["baguette", "panmeatballs", "tomsauce", "milk4"]);
onStand("blackforest", "Black Forest cake", ["choccake", "fruit1", "cream"]);
from = 18;
dish("chouxdough", "Choux dough", "d-pot", ["flour2", "milk3", "egg1"], false);
dish("choux", "Choux puffs", "d-oven", ["chouxdough"], false);
build("profiteroles", "Profiteroles", ["choux", "cream", "sweet4"]);
dish("tiramisu", "Tiramisu", "d-freezer", ["cake", "double", "cream"]);
build("glory", "Knickerbocker glory", ["vanilla", "sorbet", "fruit2", "cream"]);
from = 19;
dish("garlicbutter", "Garlic butter", "hand", ["milk3", "spice3"], false);
dish("rawkiev", "Uncooked Kiev", "hand", ["coatedchicken", "garlicbutter"], false);
dish("kiev", "Chicken Kiev", "d-fryer", ["rawkiev"]);
build("chickenrice", "Chicken rice bowl", ["ricebowl", "grilledchicken", "salad3"]);
from = 20;
dish("stickychicken", "Sticky ginger chicken", "d-wok", ["crispychicken", "sweet3", "spice2"]);
dish("specialrice", "Special fried rice", "d-wok", ["ricebowl", "crispybacon", "fish1", "egg2"]);
dish("chowmein", "Chicken chow mein", "d-wok", ["rice4", "grilledchicken", "root3"]);
from = 21;
dish("chickencurry", "Chicken curry", "d-pot", ["spice4", "chick3", "root2"]);
build("gingerhouse", "Gingerbread house", ["gingerbread", "sweet2", "sweet4"]);
from = 22;
build("katsu", "Chicken katsu curry", ["crispychicken", "curry", "ricebowl"]);
build("ramen", "Chicken ramen", ["noodlesoup", "grilledchicken", "friedegg"]);
from = 23;
build("bao", "Sticky chicken bao", ["steambuns", "stickychicken", "salad3"]);
from = 24;
dish("poached", "Poached eggs", "d-steamer", ["egg2"], false);
dish("hollandaise", "Hollandaise sauce", "d-blender", ["egg2", "milk3"], false);
build("benedict", "Eggs Benedict", ["buns", "poached", "hollandaise", "crispybacon"]);
dish("cremecaramel", "Crème caramel", "d-steamer", ["caramel", "egg3"]);
dish("custardtart", "Custard tart", "d-oven", ["pastry", "custard"]);
from = 25;
build("avobreakfast", "Avocado breakfast", ["avotoast", "friedegg", "crispybacon"]);
dish("chickenpie", "Chicken and mushroom pie", "d-oven", ["pastry", "chick3", "mush2", "milk2"]);
from = 26;
build("pestochicken", "Pesto chicken baguette", ["baguette", "grilledchicken", "pesto", "salad4"]);
dish("cannelloni", "Spinach cannelloni", "d-oven", ["pasta", "green3", "milk4", "tomsauce"]);
from = 27;
dish("softtortilla", "Soft tortilla", "d-pan", ["dough", "corn1"], false);
build("burrito", "Chicken burrito", ["softtortilla", "grilledchicken", "ricebowl", "guacamole"]);
dish("quesadilla", "Chicken quesadilla", "d-grill", ["softtortilla", "grilledchicken", "milk4"]);
build("loadednachos", "Loaded nachos", ["nachos", "cheesesauce"]);
from = 28;
build("chickenwaffles", "Fried chicken and waffles", ["waffles", "friedchicken", "sweet3"]);
build("grandbreakfast", "Grand breakfast", ["hashbrown", "fullbreakfast", "garlicmush"]);
from = 29;
build("mushcheeseburger", "Mushroom cheeseburger", ["buns", "patty", "garlicmush", "milk4"]);
onStand("mintcake", "Mint chocolate cake", ["choccake", "green2", "cream"]);
from = 30;
build("dumplingplatter", "Dumpling platter", ["dumplings", "springrolls", "prawnparcels"]);
dish("trufflemac", "Truffle macaroni", "d-oven", ["mac", "mush4"]);
from = 31;
onStand("walnutcake", "Coffee and walnut cake", ["cake", "espresso", "nut2", "cream"]);
build("tropicalpavlova", "Tropical pavlova", ["meringue", "cream", "trop3", "fruit5"]);
dish("nutchicken", "Peanut chicken", "d-wok", ["chick3", "nut3", "root2"]);
from = 32;
build("mangobowl", "Mango chicken bowl", ["ricebowl", "grilledchicken", "trop3"]);
from = 33;
dish("thaicurry", "Thai chicken curry", "d-pot", ["spice4", "trop4", "chick3"]);
build("berrygranola", "Berry granola sundae", ["granola", "cream", "fruit2"]);
from = 34;
dish("tandoori", "Tandoori chicken", "d-clay", ["chick3", "spice4", "milk1"]);
build("tandooriwrap", "Tandoori chicken wrap", ["naan", "tandoori", "salad3"]);
from = 35;
build("curryfeast", "Chicken curry feast", ["chickencurry", "ricebowl", "garlicnaan"]);
from = 36;
build("baklavasundae", "Baklava sundae", ["baklava", "vanilla", "nut4"]);
from = 37;
dish("thermidor", "Lobster thermidor", "d-oven", ["grilledlobster", "cheesesauce"]);
from = 38;
build("truffleburger", "Truffle burger", ["buns", "patty", "milk4", "mush4"]);
build("browniestack", "Brownie sundae", ["brownies", "vanilla", "caramel"]);
from = 39;
build("sushiplatter", "Sushi platter", ["sushi", "avosushi", "scampi"]);
from = 40;
build("croquembouche", "Croquembouche", ["profiteroles", "caramel"]);

from = 41;
build("hightea", "High tea", ["tea4", "muffin", "strawberrytart"]);
build("picnic", "Picnic hamper", ["cheesesandwich", "fruitsalad", "lemonade"]);
from = 42;
dish("brisket", "Smoked brisket", "d-smoker", ["meat4", "sweet1"]);
dish("smokedsalmon", "Smoked salmon", "d-smoker", ["fish4"]);
from = 43;
build("brisketroll", "Brisket roll", ["buns", "brisket", "bbqsauce", "salad2"]);
build("eggsroyale", "Eggs royale", ["buns", "poached", "hollandaise", "smokedsalmon"]);
dish("smokedcheese", "Smoked cheese", "d-smoker", ["milk4"]);
from = 44;
dish("crisppastry", "Crisp pastry", "d-oven", ["pastry", "sweet1"], false);
build("millefeuille", "Mille-feuille", ["crisppastry", "custard", "fruit2"]);
build("smokeburger", "Smokehouse burger", ["buns", "patty", "smokedcheese", "rings"]);
from = 45;
dish("bisque", "Lobster bisque", "d-pot", ["fish5", "milk2", "tomsauce"]);
dish("seafoodboil", "Seafood boil", "d-pot", ["fish5", "fish1", "corn2", "root4"]);
from = 46;
dish("hamcroissant", "Ham croissant", "hand", ["croissant", "cured1"]);
dish("salamipizza", "Salami pizza", "hand", ["pizza", "cured2"]);
from = 47;
dish("cuban", "Pressed ham sandwich", "d-waffle", ["baguette", "cured1", "milk4"]);
build("briebaguette", "Brie and honey baguette", ["baguette", "fine3", "nut4"]);
from = 48;
build("bluesteak", "Blue cheese steak", ["steak", "fine2", "garlicmush"]);
dish("chorizorice", "Chorizo and prawn rice", "d-pan", ["ricebowl", "cured3", "fish1"]);
from = 49;
dish("parmigiana", "Chicken parmigiana", "d-oven", ["crispychicken", "tomsauce", "fine4"]);
dish("margherita", "Pizza Margherita", "d-clay", ["pizzabase", "fine1", "green1"]);
from = 50;
build("fountain", "Chocolate fountain", ["sweet5", "cream", "fruitsalad", "churros"]);
dish("hambriepie", "Ham and Brie pie", "d-oven", ["pastry", "cured1", "fine3"]);
from = 51;
build("churrosundae", "Churro sundae", ["churros", "vanilla", "caramel", "sweet4"]);
dish("lemonmeringue", "Lemon meringue pie", "d-oven", ["pastry", "fruit3", "meringue"]);
from = 52;
dish("slowbeef", "Slow-cooked beef", "d-slow", ["meat4", "root2", "root3"]);
dish("pulledchicken", "Pulled chicken", "d-slow", ["chick3", "bbqsauce"]);
from = 53;
dish("slaw", "Coleslaw", "d-board", ["root3", "mayo"], false);
build("pulledroll", "Pulled chicken roll", ["buns", "pulledchicken", "slaw"]);
build("beefpotato", "Beef-loaded potato", ["bakedpotato", "slowbeef", "milk4"]);
from = 54;
dish("moroccan", "Moroccan chicken", "d-slow", ["chick2", "spice4", "fruit3"]);
dish("ragu", "Slow-cooked ragù", "d-slow", ["meat3", "tomsauce"], false);
dish("ragupasta", "Pasta with ragù", "d-pot", ["pasta", "ragu"]);
from = 55;
dish("massaman", "Coconut beef curry", "d-slow", ["meat4", "nut3", "trop4"]);
dish("beefpie", "Beef pie", "d-oven", ["pastry", "slowbeef"]);
from = 56;
build("bento", "Bento box", ["ricebowl", "sushi", "grilledsalmon"]);
build("bistroramen", "Beef ramen", ["noodlesoup", "slowbeef", "poached", "mush1"]);
from = 57;
onStand("hummingbird", "Banana pineapple cake", ["bananabread", "fruit5", "cream"]);
dish("pumpkinpie", "Pumpkin pie", "d-oven", ["pastry", "root5", "egg2"]);
from = 58;
build("philly", "Cheesesteak baguette", ["baguette", "slowbeef", "cheesesauce"]);
build("trufflerisotto", "Truffle risotto", ["risotto", "mush4", "fine4"]);
from = 59;
dish("rawravioli", "Uncooked ravioli", "hand", ["pasta", "fish5"], false);
dish("ravioli", "Lobster ravioli", "d-pot", ["rawravioli", "cheesesauce"]);
build("cheeseboard", "Cheese board", ["fine2", "fine3", "fine4", "bread"]);
from = 60;
build("harvestfeast", "Harvest feast", ["roastchicken", "honeypumpkin", "garlicgreens"]);
onStand("goldcake", "Golden anniversary cake", ["honeycake", "cream", "sweet5"]);
from = 0;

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
favourite("Rosie", "bakedcod", "Baked cod with carrots", ["Glazed carrots", "d-pan", ["root3", "milk3", "sweet3"]], ["d-oven", ["fish3", "root2"]]);
favourite("Amara", "tealoaf", "Golden tea loaf", ["Sweet tea", "hand", ["tea3", "sweet2"]], ["d-oven", ["flour2", "egg2"]]);
favourite("Theo", "wakeup", "Wake-up muffins", ["Coffee chocolate", "hand", ["espresso", "sweet4"]], ["d-oven", ["flour2", "milk1"]]);
favourite("Margaret", "oniontart", "Cheese and onion tart", ["Golden onions", "d-pan", ["root2", "milk3"]], ["d-oven", ["flour2", "milk4"]]);
favourite("Leila", "stuffedpeppers", "Stuffed peppers", ["Savoury filling", "d-pan", ["root2", "salad4"]], ["d-oven", ["salad5", "milk4"]]);
favourite("Marcus", "steaksandwich", "Steakhouse sandwich", ["Sticky onions", "d-pan", ["root2", "sweet3"]], ["d-board", ["bread", "steak"]]);
favourite("Walter", "cottagepie", "Cottage pie", ["Buttery mash", "d-pot", ["root4", "milk3", "milk1"]], ["d-oven", ["meat3", "root3"]]);
favourite("Sofia", "seafoodpasta", "Fisherman's pasta", ["Seafood sauce", "d-pan", ["fish2", "salad4", "milk3"]], ["d-pot", ["pasta", "fish1"]]);
favourite("Desmond", "pumpkinloaf", "Pumpkin loaf", ["Sweet pumpkin", "d-pot", ["root5", "sweet2"]], ["d-oven", ["flour2", "milk3"]]);
favourite("Freya", "cheesecake", "Strawberry cheesecake", ["Biscuit base", "d-board", ["cookie", "milk3"]], ["d-freezer", ["milk4", "jam"]]);
favourite("Diego", "tacos", "Crispy beef tacos", ["Corn tortillas", "d-board", ["corn1", "flour2"]], ["d-fryer", ["patty", "salad4"]]);
favourite("Nia", "teasalmon", "Tea-smoked salmon", ["Smoking mix", "hand", ["tea1", "sweet1"]], ["d-oven", ["fish4", "salad3"]]);
favourite("Dorothy", "breadpudding", "Bread and butter pudding", ["Buttered bread", "hand", ["bread", "milk3"]], ["d-oven", ["egg2", "sweet1"]]);
favourite("Hassan", "shakshuka", "Shakshuka", ["Pepper sauce", "d-pan", ["salad4", "salad5"]], ["d-pan", ["egg3", "bread"]]);
favourite("Priya", "crepes", "Banana crêpes", ["Lacy crêpes", "d-pan", ["flour2", "milk2"]], ["d-pan", ["fruit4", "caramel"]]);
favourite("Callum", "sausagerolls", "Sausage rolls", ["Unbaked sausage rolls", "hand", ["meat2", "pastry"]], ["d-oven", ["egg1", "root2"]]);

// Second favourites, asked for once the first is on the menu.
from = 19;
favourite("Rosie", "harbourstew", "Harbour stew", ["Garlic tomatoes", "d-pot", ["salad4", "spice3"]], ["d-pot", ["fish2", "fish3"]]);
from = 23;
favourite("Amara", "spicedtea", "Spiced milk tea", ["Toasted spices", "d-pan", ["spice2", "spice4"]], ["d-pot", ["tea3", "milk1"]]);
from = 20;
favourite("Theo", "coffeeice", "Coffee ice cream", ["Sweet espresso", "hand", ["espresso", "sweet2"]], ["d-freezer", ["milk2"]]);
from = 27;
favourite("Margaret", "stroganoff", "Mushroom stroganoff", ["Buttery mushrooms", "d-pan", ["mush2", "milk3"]], ["d-pot", ["rice2", "milk2"]]);
from = 32;
favourite("Leila", "jewelledrice", "Jewelled rice", ["Buttered almonds", "d-pan", ["nut1", "milk3"]], ["d-pot", ["rice2", "fruit1"]]);
from = 22;
favourite("Marcus", "chilli", "Bowl of chilli", ["Spiced beef", "d-pan", ["meat3", "spice1"]], ["d-pot", ["salad4", "corn1"]]);
from = 21;
favourite("Walter", "toad", "Toad in the hole", ["Smooth batter", "hand", ["flour2", "egg3"]], ["d-oven", ["meat2"]]);
from = 24;
favourite("Sofia", "paella", "Paella", ["Golden rice", "d-pan", ["rice2", "spice4"]], ["d-pan", ["fish1", "fish2"]]);
from = 33;
favourite("Desmond", "jerkfish", "Jerk fish", ["Hot lime marinade", "d-blender", ["spice1", "trop1"]], ["d-grill", ["fish3"]]);
from = 25;
favourite("Freya", "spicebuns", "Spiced swirl buns", ["Spiced dough", "hand", ["dough", "spice4"]], ["d-oven", ["sweet2", "milk3"]]);
from = 26;
favourite("Diego", "enchiladas", "Enchiladas", ["Chilli sauce", "d-pot", ["salad4", "spice1"]], ["d-oven", ["corn2", "milk4"]]);
from = 28;
favourite("Nia", "teaice", "Green tea ice cream", ["Tea-steeped milk", "hand", ["tea2", "milk2"]], ["d-freezer", ["sweet1"]]);
from = 30;
favourite("Dorothy", "trifle", "Cherry trifle", ["Cherry sponge", "hand", ["cake", "fruit1"]], ["d-freezer", ["cream"]]);
from = 35;
favourite("Hassan", "koftas", "Minted koftas", ["Herby mince", "d-board", ["meat3", "green2"]], ["d-clay", ["spice3"]]);
from = 29;
favourite("Priya", "samosas", "Samosas", ["Spiced potato", "d-pan", ["root4", "spice4"]], ["d-fryer", ["flour2"]]);
from = 31;
favourite("Callum", "toffeepudding", "Sticky toffee pudding", ["Toffee batter", "hand", ["caramel", "flour2"]], ["d-steamer", ["egg1"]]);
from = 0;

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
prize(17, "fritters", "Corn fritters", "d-fryer", ["corn3", "flour2", "egg3"]);
prize(18, "lemonripple", "Lemon ripple ice cream", "d-freezer", ["fruit3", "sweet3", "milk2"]);
prize(19, "alaska", "Baked Alaska", "d-oven", ["cake", "vanilla"]);
prize(20, "browniesundae", "Grand chocolate sundae", "hand", ["sundae", "choccake"]);
prize(21, "firecracker", "Firecracker noodles", "d-wok", ["rice4", "spice1", "sweet3"]);
prize(22, "katsucurry", "Crispy fish curry", "hand", ["batteredfish", "curry"]);
prize(23, "dumplingsoup", "Dumpling soup", "d-pot", ["dumplings", "spice2"]);
prize(24, "chillilobster", "Chilli lobster", "d-wok", ["fish5", "spice1", "spice3"]);
prize(25, "mushpie", "Mushroom pie", "d-oven", ["mush2", "flour2", "milk3"]);
prize(26, "pestopizza", "Pesto pizza", "hand", ["pizza", "pesto"]);
prize(27, "burritobowl", "Burrito bowl", "hand", ["ricebowl", "guacamole"]);
prize(28, "breakfastwaffles", "Breakfast waffles", "hand", ["waffles", "baconeggs"]);
prize(29, "stuffedmush", "Stuffed mushrooms", "d-oven", ["mush3", "milk4", "green1"]);
prize(30, "wellington", "Beef Wellington", "d-oven", ["steak", "mush2", "pastry"]);
prize(31, "chocorange", "Chocolate orange cake", "hand", ["choccake", "trop2"]);
prize(32, "satay", "Vegetable satay", "hand", ["skewers", "nut3"]);
prize(33, "mangocheesecake", "Mango cheesecake", "glass3", ["cookie", "trop3", "milk4"]);
prize(34, "trufflepizza", "Truffle pizza", "d-clay", ["pizzabase", "milk4", "mush4"]);
prize(35, "biryani", "Biryani", "d-clay", ["ricebowl", "spice4", "root2"]);
prize(36, "honeysalmon", "Honey glazed salmon", "d-clay", ["fish4", "spice2", "nut4"]);
prize(37, "pralinecroissant", "Praline croissant", "hand", ["choccroissant", "nut2"]);
prize(38, "lobsternoodles", "Lobster noodles", "d-wok", ["rice4", "fish5", "spice2"]);
prize(39, "islandsundae", "Island sundae", "hand", ["sundae", "trop3"]);
prize(40, "banquet", "Grand banquet", "hand", ["seafoodplatter", "trufflesteak"]);
prize(41, "sundayroast", "Sunday roast", "d-chef", ["roastchicken", "bakedpotato", "garlicgreens"]);
prize(42, "smokeplatter", "Smokehouse platter", "d-chef", ["brisket", "wings", "grilledcorn"]);
prize(43, "blinis", "Smoked salmon blinis", "d-chef", ["pancakes", "smokedsalmon", "cream"]);
prize(44, "opera", "Opera cake", "d-chef", ["choccake", "espresso", "cream"]);
prize(45, "seafoodtower", "Seafood tower", "d-chef", ["grilledlobster", "mussels", "sushi"]);
prize(46, "fourcheese", "Four cheese pizza", "d-chef", ["pizza", "fine1", "fine2", "fine4"]);
prize(47, "muffuletta", "Deli stack", "d-chef", ["bread", "cured1", "cured2", "fine1", "salad5"]);
prize(48, "tapas", "Tapas board", "d-chef", ["garlicprawns", "cured3", "garlicmush"]);
prize(49, "calzone", "Calzone", "d-oven", ["pizzabase", "fine1", "cured2"]);
prize(50, "weddingcake", "Wedding cake", "glass3", ["cake", "strawberrycake", "cream"]);
prize(51, "dessertboard", "Dessert board", "d-chef", ["cherrypie", "brownies", "vanilla"]);
prize(52, "winterstew", "Winter stew", "d-slow", ["meat4", "mush2", "root5"]);
prize(53, "poutine", "Poutine", "d-chef", ["fries", "slowbeef", "fine1"]);
prize(54, "grandlasagne", "Grand lasagne", "d-oven", ["pasta", "ragu", "cheesesauce"]);
prize(55, "thali", "Curry banquet", "d-chef", ["curry", "ricebowl", "naan", "salad3"]);
prize(56, "sushiboat", "Sushi boat", "d-chef", ["sushi", "ricebowl", "grilledlobster"]);
prize(57, "tropicalgateau", "Tropical gateau", "glass3", ["cake", "cream", "trop3", "trop4"]);
prize(58, "towerburger", "Tower burger", "d-chef", ["buns", "patty", "crispychicken", "crispybacon", "milk4"]);
prize(59, "tastingplate", "Chef's tasting plate", "d-chef", ["steak", "garlicprawns", "risotto"]);
prize(60, "bistrofeast", "The bistro feast", "d-chef", ["roastchicken", "grilledlobster", "gardensalad", "bread"]);

// ---------------------------------------------------------------------------
// Derived facts
// ---------------------------------------------------------------------------

/** A name in the middle of a sentence. "XL" and "BLT" stay as they are. */
export const lowName = (id: string): string => ITEMS[id].name.replace(/\S+/g, w => (w.length > 1 && w === w.toUpperCase() ? w : w.toLowerCase()));

export const RECIPE_FOR: Record<string, Recipe> = Object.fromEntries(RECIPES.filter(r => !r.alt).map(r => [r.out, r]));
const WAYS = new Map<string, Recipe[]>();
for (const r of RECIPES) if (!ITEMS[r.out].chain) WAYS.set(r.out, [...(WAYS.get(r.out) ?? []), r]);
/** The way to make something that leaves the least to do, given what is there already: an iced coffee only needs syrup and milk to be an iced vanilla latte. */
export function recipeWith(id: string, have: Record<string, number>): Recipe {
  const main = RECIPE_FOR[id], ways = WAYS.get(id);
  if (!ways || ways.length < 2) return main;
  const known = new Map<string, number>();
  const work = (x: string): number => {
    if (have[x]) return 0;
    let n = known.get(x);
    if (n === undefined) known.set(x, (n = WAYS.has(x) ? Math.min(...WAYS.get(x)!.map(cost)) : effort(x)));
    return n;
  };
  const cost = (r: Recipe): number => partsFor(r).reduce((n, i) => n + work(i), 1);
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

const effortOf: Record<string, number> = {};
/** Roughly how many taps and steps an item takes from scratch. Drives rewards and order difficulty. */
export function effort(id: string): number {
  if (effortOf[id] !== undefined) return effortOf[id];
  const def = ITEMS[id];
  if (def.kind !== "food") return 0;
  const made = (r: Recipe) => 1 + partsFor(r).reduce((n, i) => n + effort(i), 0);
  if (def.chain) return (effortOf[id] = 2 ** (def.tier! - 1) * (CHAINS[def.chain].gen ? 1 : made(RECIPE_FOR[CHAINS[def.chain].items[0]])));
  return (effortOf[id] = made(RECIPE_FOR[id]));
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

/** What something goes into, each dish once. The other ways to make a coffee only count for coffees, or milk would list them all. */
export function usedIn(id: string, knows: Knows): Recipe[] {
  const list = RECIPES.filter(r => (!r.alt || ITEMS[id].shelf === "coffee") && partsFor(r).includes(id) && knows(r.out));
  return list.filter((r, i) => list.findIndex(x => x.out === r.out) === i);
}

/** Level at which a chain is first good for something. Its stall holds it back until then. */
export const chainFrom = (chain: string): number =>
  Math.min(...CHAINS[chain].items.flatMap(i => [...(ITEMS[i].serve ? [i] : []), ...usedIn(i, x => !ITEMS[x].secret && !ITEMS[x].puzzle).map(r => r.out)].map(unlockLevel)));

/** Close relatives: steps of one merge chain, or a food and something made directly from it. */
export function related(a: string, b: string): boolean {
  const chain = ITEMS[a].chain;
  return (!!chain && chain === ITEMS[b].chain) || !!RECIPE_FOR[a]?.inputs.includes(b) || !!RECIPE_FOR[b]?.inputs.includes(a);
}

export const FOODS = Object.values(ITEMS).filter(i => i.kind === "food");
export const MAX_UNLOCK = 60;

/** New orderable dishes at a level, apart from secret and puzzle ones. */
export const newAt = (level: number): string[] => FOODS.filter(f => f.serve && !f.secret && !f.puzzle && unlockLevel(f.id) === level).map(f => f.id);
