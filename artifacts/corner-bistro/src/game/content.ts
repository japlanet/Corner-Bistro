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
  /** Part of a regular's secret dish: which of FAVOURITES, and which step makes it. Hidden until that step is worked out. */
  secret?: { of: number; step: number };
  /** Won by solving this level's board puzzle, and unknown until then. */
  puzzle?: number;
  /** Not on offer before this level, even if it could be made sooner. */
  from?: number;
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
  { id: "g-market", name: "Spice market", level: 19, chains: ["rice", "spice"] },
  { id: "g-garden", name: "Kitchen garden", level: 25, chains: ["green", "mush"] },
  { id: "g-island", name: "Island cart", level: 31, chains: ["trop", "nut"] },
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
  { id: "d-wok", name: "Wok", level: 20, verb: "Stir-fry" },
  { id: "d-steamer", name: "Bamboo steamer", level: 23, verb: "Steam" },
  { id: "d-waffle", name: "Waffle iron", level: 28, verb: "Press" },
  { id: "d-clay", name: "Clay oven", level: 34, verb: "Roast" },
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
chain("rice", "Rice and noodles", ["Grains of rice", "Cup of rice", "Sack of rice", "Rice noodles"], []);
chain("spice", "Spices", ["Chilli", "Ginger", "Garlic", "Spice blend"], []);
chain("green", "Greens", ["Basil", "Mint", "Spinach", "Broccoli", "Avocado"], []);
chain("mush", "Mushrooms", ["Button mushroom", "Brown mushrooms", "Flat mushroom", "Truffle"], []);
chain("trop", "Island fruit", ["Lime", "Orange", "Mango", "Coconut", "Fruit hamper"], [5]);
chain("nut", "Nuts and honey", ["Almonds", "Walnuts", "Peanut butter", "Honey pot"], []);

/** Dishes added while this is set go on the menu at that level. */
let from = 0;

/** A dish and how to make it. `serve: false` marks steps nobody would order on their own. */
function dish(id: string, name: string, via: string, inputs: string[], serve = true) {
  ITEMS[id] = { id, name, kind: "food", serve, ...(from ? { from } : {}) };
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
// By level: something new on the menu at every one
// ---------------------------------------------------------------------------

from = 8;
dish("bruschetta", "Bruschetta", "hand", ["bread", "salad4"]);
dish("potatosoup", "Potato soup", "d-pot", ["root4", "milk2"]);
dish("carrotcake", "Carrot cake", "d-oven", ["flour2", "egg2", "root3"]);
from = 11;
dish("meatballs", "Pasta and meatballs", "d-pot", ["pasta", "meat3"]);
dish("fishcakes", "Fishcakes", "d-pan", ["fish3", "root4"]);
dish("club", "Club sandwich", "hand", ["deli", "crispybacon"]);
from = 13;
dish("cheesyfries", "Cheesy fries", "hand", ["fries", "milk4"]);
dish("scampi", "Fried prawns", "d-fryer", ["fish1", "flour2"]);
dish("churros", "Churros", "d-fryer", ["flour4", "sweet2"]);
from = 17;
dish("strawberrytart", "Strawberry tart", "d-oven", ["fruit2", "flour2", "milk2"]);
dish("bananabread", "Banana bread", "d-oven", ["fruit4", "flour2", "egg2"]);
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
dish("rawdumplings", "Raw dumplings", "hand", ["flour3", "meat2"], false);
dish("dumplings", "Steamed dumplings", "d-steamer", ["rawdumplings"]);
dish("gingerfish", "Steamed ginger fish", "d-steamer", ["fish3", "spice2"]);
dish("steambuns", "Steamed buns", "d-steamer", ["flour3", "sweet1"]);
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
dish("spinachpie", "Spinach pie", "d-oven", ["flour2", "green3", "milk4"]);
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
dish("honeycake", "Honey cake", "d-oven", ["flour2", "egg2", "nut4"]);
from = 33;
dish("stickyrice", "Mango sticky rice", "d-steamer", ["rice2", "trop3"]);
dish("granola", "Honey granola", "d-oven", ["corn1", "nut2", "nut4"]);
dish("coconutcurry", "Coconut prawn curry", "d-pot", ["spice4", "trop4", "fish1"]);
dish("limepie", "Frozen lime pie", "d-freezer", ["cookie", "trop1", "milk2"]);
from = 34;
dish("naan", "Naan bread", "d-clay", ["flour3"]);
dish("spicedsalmon", "Spiced salmon", "d-clay", ["fish4", "spice4"]);
dish("mushpizza", "Mushroom pizza", "d-clay", ["pizzabase", "milk4", "mush2"]);
from = 35;
dish("garlicnaan", "Garlic naan", "hand", ["naan", "spice3"]);
dish("currynaan", "Curry and naan", "hand", ["curry", "naan"]);
dish("honeypumpkin", "Honey roast pumpkin", "d-clay", ["root5", "nut4"]);
dish("kebabs", "Spiced beef kebabs", "d-clay", ["meat4", "spice1", "salad5"]);
from = 36;
dish("baklava", "Baklava", "d-clay", ["flour4", "nut2", "nut4"]);
dish("coconutcake", "Coconut cake", "hand", ["cake", "trop4"]);
dish("orangecake", "Orange cake", "d-oven", ["flour2", "egg3", "trop2"]);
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
dish("celebrationcake", "Celebration cake", "hand", ["strawberrycake", "sweet5"]);
dish("trufflesteak", "Truffle steak", "hand", ["steak", "mush4"]);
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
favourite("Callum", "sausagerolls", "Sausage rolls", ["Unbaked sausage rolls", "hand", ["meat2", "flour4"]], ["d-oven", ["egg1", "root2"]]);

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
favourite("Freya", "spicebuns", "Spiced swirl buns", ["Spiced dough", "hand", ["flour3", "spice4"]], ["d-oven", ["sweet2", "milk3"]]);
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
prize(17, "fritters", "Corn fritters", "d-fryer", ["corn3", "flour3", "egg3"]);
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
prize(30, "wellington", "Beef Wellington", "d-oven", ["steak", "mush2", "flour2"]);
prize(31, "chocorange", "Chocolate orange cake", "hand", ["choccake", "trop2"]);
prize(32, "satay", "Vegetable satay", "hand", ["skewers", "nut3"]);
prize(33, "mangocheesecake", "Mango cheesecake", "d-freezer", ["cookie", "trop3", "milk4"]);
prize(34, "trufflepizza", "Truffle pizza", "d-clay", ["pizzabase", "milk4", "mush4"]);
prize(35, "biryani", "Biryani", "d-clay", ["ricebowl", "spice4", "root2"]);
prize(36, "honeysalmon", "Honey glazed salmon", "d-clay", ["fish4", "spice2", "nut4"]);
prize(37, "pralinecroissant", "Praline croissant", "hand", ["choccroissant", "nut2"]);
prize(38, "lobsternoodles", "Lobster noodles", "d-wok", ["rice4", "fish5", "spice2"]);
prize(39, "islandsundae", "Island sundae", "hand", ["sundae", "trop3"]);
prize(40, "banquet", "Grand banquet", "hand", ["seafoodplatter", "trufflesteak"]);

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
  return (levelOf[id] = Math.max(def.from ?? 0, r.via === "hand" ? 1 : levelOf[r.via], ...r.inputs.map(unlockLevel)));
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
export const MAX_UNLOCK = 40;

/** New orderable dishes at a level, apart from secret and puzzle ones. */
export const newAt = (level: number): string[] => FOODS.filter(f => f.serve && !f.secret && !f.puzzle && unlockLevel(f.id) === level).map(f => f.id);
