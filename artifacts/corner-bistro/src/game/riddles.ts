// Riddle orders: a customer describes a craving and the player decides which dish fits.
//
// What is in a dish and how it is cooked is read from the recipes, so those clues are
// always exactly true. Taste, warmth and texture are lists; a dish that could go either
// way is a "maybe" there, never gets such a clue written about it, and always counts as fitting.

import { COFFEES } from "./coffee.ts";
import { ITEMS, RECIPE_FOR } from "./content.ts";

type Fit = boolean | "maybe";
export interface Clue {
  /** Only one clue of each group per riddle. */
  group: string;
  fit: (id: string) => Fit;
  /** Different ways of saying it. */
  says: string[];
}

interface Facts { chains: Set<string>; /** Leaving out what is only there because dough is. */ plain: Set<string>; ways: Set<string>; parts: Set<string> }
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
      if (id !== "dough") f.plain.forEach(x => out.plain.add(x));
      f.ways.forEach(x => out.ways.add(x));
      f.parts.forEach(x => out.parts.add(x));
    }
  }
  if (id === "dough") out.plain.add("flour");
  facts.set(id, out);
  return out;
}

/** The milk and egg in dough are a "maybe": few people would think of them in a pizza. */
const uses = (...chains: string[]) => (id: string): Fit => chains.some(c => factsOf(id).plain.has(c)) || (chains.some(c => factsOf(id).chains.has(c)) ? "maybe" : false);
const without = (...chains: string[]) => (id: string): Fit => { const has = uses(...chains)(id); return has === "maybe" ? has : !has; };
const cooked = (...ways: string[]) => (id: string) => ways.some(w => factsOf(id).ways.has(w));
/** Counts as fitting with one of these in it, though nobody would be sure: such a dish never gets the clue written about it. */
const nearly = (fit: (id: string) => Fit, ...parts: string[]) => (id: string): Fit => fit(id) || (has(...parts)(id) ? "maybe" : false);
const has = (...parts: string[]) => (id: string): Fit => parts.some(x => factsOf(id).parts.has(x));
const list = (yes: string, maybe = "") => {
  const y = new Set(yes.split(" ")), m = new Set(maybe.split(" "));
  return (id: string): Fit => (y.has(id) ? true : m.has(id) ? "maybe" : false);
};

/** Later dishes, one line each: how they are served, how they taste, how they are eaten. A "?" means it could go either way. */
export const FEEL: Record<string, string> = {
  bagel: "hot? cold? savoury hands", salmonbagel: "cold? hot? savoury hands",
  bruschetta: "cold? hot? savoury hands crunchy", potatosoup: "hot savoury spoon", carrotcake: "cold? hot? sweet hands? spoon?",
  meatballs: "hot savoury", fishcakes: "hot savoury hands? crunchy?", club: "cold? hot? savoury hands crunchy?",
  cheesyfries: "hot savoury hands crunchy?", scampi: "hot savoury hands? crunchy", churros: "hot sweet hands crunchy?",
  strawberrytart: "cold? hot? sweet hands? spoon? crunchy?", bananabread: "cold? hot? sweet hands", pineapplepizza: "hot savoury sweet? hands",
  ricebowl: "hot savoury spoon?", salmonbowl: "hot? cold? savoury spoon?", ricepudding: "hot cold? sweet spoon", garlicbread: "hot savoury hands crunchy",
  friedrice: "hot savoury spoon?", noodles: "hot savoury", chilliprawns: "hot savoury hands?",
  gingertea: "drink hot sweet? savoury?", gingerbread: "cold? hot? sweet hands crunchy", curry: "hot savoury spoon?",
  curryrice: "hot savoury spoon?", beefnoodles: "hot savoury", noodlesoup: "hot savoury spoon",
  dumplings: "hot savoury hands?", gingerfish: "hot savoury", steambuns: "hot sweet? savoury? hands",
  sweetsour: "hot savoury sweet?", prawnparcels: "hot savoury hands?", custard: "hot? cold? sweet spoon",
  mushsoup: "hot savoury spoon", garlicmush: "hot savoury", avotoast: "cold? hot? savoury hands crunchy?", minttea: "drink hot sweet? savoury?",
  pestopasta: "hot savoury", mushomelette: "hot savoury", spinachpie: "hot? cold? savoury hands? crunchy?",
  risotto: "hot savoury spoon?", guacamole: "cold savoury spoon?", tortillachips: "cold? hot? savoury hands crunchy", nachos: "hot? cold? savoury hands crunchy", garlicgreens: "hot savoury crunchy?",
  waffles: "hot sweet? savoury? hands? crunchy?", berrywaffles: "hot sweet hands? crunchy?", panini: "hot savoury hands crunchy", hashbrown: "hot savoury hands? crunchy",
  grilledmush: "hot savoury", mushburger: "hot savoury hands", mintchoc: "cold sweet spoon", icewaffles: "hot? cold? sweet spoon? crunchy?",
  trufflepasta: "hot savoury", springrolls: "hot savoury hands crunchy", greensmoothie: "drink cold sweet? savoury? spoon?",
  trop5: "cold sweet hands", orangejuice: "drink cold sweet", limecooler: "drink cold sweet? savoury?", nuttoast: "cold? hot? sweet? savoury? hands crunchy?", almondbiscuits: "cold? hot? sweet? savoury? hands crunchy",
  mangolassi: "drink cold sweet spoon?", padthai: "hot savoury crunchy?", honeycake: "cold? hot? sweet hands? spoon?",
  stickyrice: "hot? cold? sweet spoon?", granola: "cold sweet crunchy spoon", coconutcurry: "hot savoury spoon?", limepie: "cold sweet spoon? hands? crunchy?",
  naan: "hot savoury hands", spicedsalmon: "hot savoury", mushpizza: "hot savoury hands",
  garlicnaan: "hot savoury hands", currynaan: "hot savoury hands? spoon?", honeypumpkin: "hot sweet? savoury?", kebabs: "hot savoury hands?",
  baklava: "cold? hot? sweet hands crunchy", coconutcake: "cold? hot? sweet hands? spoon?", orangecake: "cold? hot? sweet hands? spoon?",
  lobsterroll: "hot? cold? savoury hands", mangosorbet: "cold sweet spoon", almondcroissant: "cold? hot? sweet? savoury? hands crunchy?",
  trufflefries: "hot savoury hands crunchy", coconutprawns: "hot savoury hands? crunchy", brownies: "cold? hot? sweet hands",
  avosushi: "cold savoury hands?", honeywaffles: "hot sweet hands? crunchy?", coconutcooler: "drink cold sweet spoon?",
  seafoodplatter: "hot savoury hands?", celebrationcake: "cold? hot? sweet hands? spoon?", trufflesteak: "hot savoury",
  firecracker: "hot savoury sweet?", katsucurry: "hot savoury crunchy? spoon?", dumplingsoup: "hot savoury spoon", chillilobster: "hot savoury hands?",
  mushpie: "hot savoury crunchy? hands?", pestopizza: "hot savoury hands", burritobowl: "hot? cold? savoury spoon?", breakfastwaffles: "hot savoury sweet? crunchy?",
  stuffedmush: "hot savoury hands?", wellington: "hot savoury crunchy?", chocorange: "cold? hot? sweet hands? spoon?", satay: "hot savoury hands? crunchy?",
  mangocheesecake: "cold sweet spoon? hands?", trufflepizza: "hot savoury hands", biryani: "hot savoury spoon?", honeysalmon: "hot savoury sweet?",
  pralinecroissant: "cold? hot? sweet hands crunchy?", lobsternoodles: "hot savoury", islandsundae: "cold sweet spoon", banquet: "hot savoury hands?",
  harbourstew: "hot savoury spoon", spicedtea: "drink hot sweet? savoury?", coffeeice: "cold sweet spoon", stroganoff: "hot savoury spoon?",
  jewelledrice: "hot savoury sweet? spoon? crunchy?", chilli: "hot savoury spoon", toad: "hot savoury crunchy?", paella: "hot savoury spoon?",
  jerkfish: "hot savoury", spicebuns: "hot? cold? sweet hands", enchiladas: "hot savoury hands?", teaice: "cold sweet spoon",
  trifle: "cold sweet spoon", koftas: "hot savoury hands?", samosas: "hot savoury hands crunchy", toffeepudding: "hot sweet spoon",
  // Dishes made in stages.
  breakfastroll: "hot savoury hands", chickenburger: "hot savoury hands", bbqburger: "hot savoury hands", fishburger: "hot savoury hands", meatballsub: "hot savoury hands",
  bao: "hot savoury hands", pestochicken: "hot savoury hands", burrito: "hot savoury hands", quesadilla: "hot savoury hands", mushcheeseburger: "hot savoury hands",
  tandooriwrap: "hot savoury hands", truffleburger: "hot savoury hands", brisketroll: "hot savoury hands", smokeburger: "hot savoury hands", pulledroll: "hot savoury hands",
  philly: "hot savoury hands", towerburger: "hot savoury hands", salamipizza: "hot savoury hands", margherita: "hot savoury hands", fourcheese: "hot savoury hands",
  calzone: "hot savoury hands", friedchicken: "hot savoury hands crunchy", crispychicken: "hot savoury hands? crunchy", chickenchips: "hot savoury hands? crunchy",
  kiev: "hot savoury hands? crunchy", pasty: "hot savoury hands? crunchy?", loadedfries: "hot savoury hands? crunchy?", stickychicken: "hot savoury hands? crunchy?",
  chickenpie: "hot savoury hands? crunchy?", parmigiana: "hot savoury hands? crunchy?", hambriepie: "hot savoury hands? crunchy?", beefpie: "hot savoury hands? crunchy?",
  poutine: "hot savoury hands? crunchy?", pastabake: "hot savoury", grilledchicken: "hot savoury", roastchicken: "hot savoury", chowmein: "hot savoury", cannelloni: "hot savoury",
  trufflemac: "hot savoury", nutchicken: "hot savoury", tandoori: "hot savoury", thermidor: "hot savoury", bluesteak: "hot savoury", slowbeef: "hot savoury", pulledchicken: "hot savoury",
  beefpotato: "hot savoury", moroccan: "hot savoury", ragupasta: "hot savoury", ravioli: "hot savoury", brisket: "hot savoury", seafoodboil: "hot savoury", sundayroast: "hot savoury",
  harvestfeast: "hot savoury", grandlasagne: "hot savoury", tastingplate: "hot savoury", bistrofeast: "hot savoury", benedict: "hot savoury", eggsroyale: "hot savoury",
  wings: "hot savoury hands?", smokeplatter: "hot savoury hands?", dumplingplatter: "hot savoury hands?", seafoodtower: "hot savoury hands?", tapas: "hot savoury hands?",
  fishchowder: "hot savoury spoon", chickensoup: "hot savoury spoon", bisque: "hot savoury spoon", ramen: "hot savoury spoon", bistroramen: "hot savoury spoon",
  chickenrice: "hot savoury spoon?", specialrice: "hot savoury spoon?", chickencurry: "hot savoury spoon?", katsu: "hot savoury spoon?", mangobowl: "hot savoury spoon?",
  thaicurry: "hot savoury spoon?", curryfeast: "hot savoury spoon?", chorizorice: "hot savoury spoon?", trufflerisotto: "hot savoury spoon?", massaman: "hot savoury spoon?",
  winterstew: "hot savoury spoon?", thali: "hot savoury spoon?", chickenbacon: "hot? cold? savoury hands", prawnroll: "hot? cold? savoury hands", hamcroissant: "hot? cold? savoury hands",
  muffuletta: "hot? cold? savoury hands", briebaguette: "hot? cold? savoury hands", blt: "hot? cold? savoury hands crunchy?", cuban: "hot savoury hands crunchy?",
  bacsalad: "cold? hot? savoury", smokedsalmon: "cold? hot? savoury", bento: "cold? hot? savoury", grandbreakfast: "hot savoury crunchy?", avobreakfast: "hot savoury crunchy?",
  chickenwaffles: "hot savoury sweet? hands? crunchy?", loadednachos: "hot? cold? savoury hands crunchy", sushiplatter: "cold? hot? savoury hands?", sushiboat: "cold? hot? savoury hands?",
  smokedcheese: "cold? hot? savoury hands?", cheeseboard: "cold? hot? savoury hands?", blinis: "cold? hot? savoury hands?", picnic: "cold? hot? sweet? savoury? hands?",
  hightea: "cold? hot? sweet? savoury? hands?", breakfasttray: "cold? hot? sweet? savoury? hands?", baguette: "cold? hot? savoury? hands", grandpancakes: "hot sweet hands? spoon?",
  meringue: "cold sweet crunchy spoon?", victoria: "cold? hot? sweet hands? spoon?", blackforest: "cold? hot? sweet hands? spoon?", mintcake: "cold? hot? sweet hands? spoon?",
  choccheesecake: "cold sweet hands? spoon?", vanillacheesecake: "cold sweet hands? spoon?", lemoncheesecake: "cold sweet hands? spoon?",
  walnutcake: "cold? hot? sweet hands? spoon?", custardtart: "cold? hot? sweet hands? spoon?", lemonmeringue: "cold? hot? sweet hands? spoon?", hummingbird: "cold? hot? sweet hands? spoon?",
  pumpkinpie: "cold? hot? sweet hands? spoon?", goldcake: "cold? hot? sweet hands? spoon?", opera: "cold? hot? sweet hands? spoon?", weddingcake: "cold? hot? sweet hands? spoon?",
  tropicalgateau: "cold? hot? sweet hands? spoon?", dessertboard: "cold? hot? sweet hands? spoon?", pavlova: "cold sweet spoon crunchy?", tropicalpavlova: "cold sweet spoon crunchy?",
  berrygranola: "cold sweet spoon crunchy?", baklavasundae: "cold sweet spoon crunchy?", tiramisu: "cold sweet spoon", glory: "cold sweet spoon",
  gingerhouse: "cold? hot? sweet hands crunchy", profiteroles: "cold? hot? sweet hands? spoon? crunchy?", croquembouche: "cold? hot? sweet hands? spoon? crunchy?",
  millefeuille: "cold? hot? sweet hands? spoon? crunchy?", fountain: "cold? hot? sweet hands? spoon? crunchy?", churrosundae: "cold sweet spoon? crunchy?",
  browniestack: "cold sweet spoon? crunchy?", cremecaramel: "cold? hot? sweet spoon", coffeetray: "drink? hot? cold? sweet? savoury?",
  // Drinks that are more than coffee, milk, syrup and ice.
  double: "drink hot sweet? savoury?", iceddouble: "drink cold sweet? savoury?", flatwhite: "drink hot sweet? savoury?", decafcapp: "drink hot sweet? savoury?", xlcapp: "drink hot sweet? savoury?",
  milktea: "drink hot sweet? savoury?", vanillamilktea: "drink hot sweet", caramelmilktea: "drink hot sweet", icedmilktea: "drink cold sweet? savoury?",
  decafmocha: "drink hot sweet", xlmocha: "drink hot sweet", hazelmocha: "drink hot sweet", mintmocha: "drink hot sweet", orangemocha: "drink hot sweet", icedmocha: "drink cold sweet",
  icedchoc: "drink cold sweet", creamchoc: "drink hot sweet spoon?", hazelchoc: "drink hot sweet", minthotchoc: "drink hot sweet",
  vienna: "drink hot sweet? savoury? spoon?", caramelcream: "drink hot sweet spoon?", gingerlatte: "drink hot sweet? savoury?", spicedlatte: "drink hot sweet? savoury?", pumpkinlatte: "drink hot sweet? savoury?",
  frappe: "drink cold sweet? savoury? spoon?", vanillafrappe: "drink cold sweet spoon?", caramelfrappe: "drink cold sweet spoon?", hazelfrappe: "drink cold sweet spoon?", mochafrappe: "drink cold sweet spoon?", mintfrappe: "drink cold sweet spoon?",
  affogato: "drink? cold? hot? sweet spoon", chocaffogato: "drink? cold? hot? sweet spoon",
  honeylatte: "drink hot sweet", almondlatte: "drink hot sweet? savoury?", coconutlatte: "drink cold sweet? savoury?",
};
for (const c of COFFEES) if (c.id !== "espresso" && c.id !== "latte") FEEL[c.id] = `drink ${c.ice ? "cold" : "hot"} ${c.syrup ? "sweet" : "sweet? savoury?"}`;
const feels = (id: string, word: string): Fit => {
  const words = FEEL[id].split(" ");
  return words.includes(word) || (words.includes(word + "?") ? "maybe" : false);
};

const listed = (yes: string, maybe: string, word: string) => {
  const old = list(yes, maybe);
  return (id: string): Fit => (FEEL[id] ? feels(id, word) : old(id));
};

const drink = listed("tropical tea3 tea4 milk1 espresso hotchoc latte cappuccino mocha smoothie milkshake lemonade cooler icedcoffee icedtea", "tea5", "drink");
const eat = (id: string): Fit => { const d = drink(id); return d === "maybe" ? d : !d; };

export const CLUES: Record<string, Clue> = {
  drink: { group: "form", fit: drink, says: ["Just something to drink.", "I'm thirsty, not hungry."] },
  eat: { group: "form", fit: eat, says: ["Something to eat, not a drink.", "I'm properly hungry, so not a drink."] },
  warm: {
    group: "heat", says: ["Something served hot.", "I'm chilly, so make it hot."],
    fit: listed(
      "croque loadedpotato onionsoup lasagne carbonara surfturf fishpie baconburger fritters tea3 tea4 espresso hotchoc latte cappuccino mocha friedegg pancakes syruppancakes omelette frenchtoast grilledcheese bakedpotato pizza tomatosoup vegsoup pumpkinsoup pomodoro mac mussels crispybacon sausages baconeggs fullbreakfast garlicprawns steak grilledsalmon grilledlobster skewers burger cheeseburger hotdog fries rings batteredfish fishchips steakfrites grilledcorn chowder berrypancakes bakedcod stuffedpeppers cottagepie seafoodpasta tacos shakshuka crepes",
      "syrupbiscuits shortbread toffeedoughnut lemontart chocpopcorn alaska tea5 bread croissant choccroissant cookie muffin doughnut chocdoughnut cherrypie popcorn butterpopcorn caramelpopcorn oniontart steaksandwich teasalmon breadpudding sausagerolls wakeup tealoaf pumpkinloaf jamtoast", "hot"),
  },
  cold: {
    group: "heat", says: ["Something served cold.", "Nothing hot. I've been in the sun."],
    fit: listed(
      "caprese tropical lemonripple browniesundae milk1 smoothie milkshake lemonade cooler vanilla chocice sorbet icedcoffee icedtea sundae bananasplit gardensalad greeksalad fruitsalad sushi cheesesandwich deli cheesecake",
      "syrupbiscuits shortbread toffeedoughnut lemontart chocpopcorn alaska tea5 milk5 fruit5 sweet4 sweet5 jam jamtoast cake choccake strawberrycake cherrypie bread croissant choccroissant cookie muffin doughnut chocdoughnut popcorn butterpopcorn caramelpopcorn oniontart steaksandwich teasalmon breadpudding sausagerolls wakeup tealoaf pumpkinloaf", "cold"),
  },
  sweet: {
    group: "taste", says: ["Something sweet.", "I have a sweet tooth today."],
    fit: listed(
      "syrupbiscuits shortbread toffeedoughnut lemontart tropical chocpopcorn lemonripple alaska browniesundae sweet4 sweet5 hotchoc mocha choccroissant cookie muffin cake choccake syruppancakes doughnut chocdoughnut berrypancakes fruitsalad cherrypie strawberrycake jam jamtoast smoothie milkshake lemonade cooler caramelpopcorn vanilla chocice sorbet sundae bananasplit fruit5 tealoaf wakeup pumpkinloaf cheesecake breadpudding crepes",
      "tea3 tea4 tea5 milk1 latte cappuccino icedcoffee icedtea croissant pancakes frenchtoast popcorn", "sweet"),
  },
  savoury: {
    group: "taste", says: ["Something savoury.", "Not dessert. Something savoury."],
    fit: listed(
      "croque loadedpotato onionsoup lasagne carbonara surfturf fishpie baconburger fritters caprese milk5 cheesesandwich friedegg omelette grilledcheese bakedpotato pizza deli gardensalad greeksalad tomatosoup vegsoup pumpkinsoup pomodoro mac mussels crispybacon sausages baconeggs fullbreakfast sushi garlicprawns steak grilledsalmon grilledlobster skewers burger cheeseburger hotdog fries rings batteredfish fishchips steakfrites grilledcorn chowder butterpopcorn bakedcod oniontart stuffedpeppers steaksandwich cottagepie seafoodpasta tacos teasalmon shakshuka sausagerolls",
      "bread tea5 croissant popcorn pancakes frenchtoast", "savoury"),
  },
  crunchy: {
    group: "bite", says: ["It has to have some crunch.", "Something crunchy."],
    fit: listed("syrupbiscuits shortbread chocpopcorn fritters cookie crispybacon fries rings batteredfish fishchips popcorn butterpopcorn caramelpopcorn tacos", "croque baconburger bread gardensalad greeksalad steakfrites sausagerolls sweet4 grilledcheese croissant choccroissant cherrypie oniontart baconeggs fullbreakfast grilledcorn", "crunchy"),
  },
  hands: {
    group: "bite", says: ["Something I can eat with my hands.", "Finger food, please."],
    fit: listed(
      "syrupbiscuits shortbread toffeedoughnut baconburger chocpopcorn bread croissant choccroissant cookie muffin cheesesandwich deli pizza burger cheeseburger hotdog fries rings doughnut chocdoughnut popcorn butterpopcorn caramelpopcorn tacos sausagerolls steaksandwich wakeup grilledcheese jamtoast sweet4 sweet5",
      "croque fritters lemontart tea5 grilledcorn crispybacon sushi skewers tealoaf pumpkinloaf cake choccake strawberrycake fruit5 milk5 batteredfish fishchips sausages oniontart cheesecake crepes steakfrites cherrypie", "hands"),
  },
  spoon: {
    group: "bite", says: ["Something to eat with a spoon.", "Just hand me a spoon."],
    fit: listed("onionsoup lemonripple browniesundae tomatosoup vegsoup pumpkinsoup chowder vanilla chocice sorbet sundae bananasplit", "alaska tropical fishpie lasagne lemontart breadpudding cottagepie shakshuka mac jam fruitsalad seafoodpasta mussels cake choccake strawberrycake cheesecake cherrypie smoothie milkshake", "spoon"),
  },
  fish: { group: "has", fit: uses("fish"), says: ["Something from the sea."] },
  meat: { group: "has", fit: uses("meat", "chick", "cured"), says: ["Something with meat in it."] },
  egg: { group: "has", fit: uses("egg"), says: ["There should be egg in it somewhere.", "Made with egg, even if I can't see it."] },
  fruit: { group: "has", fit: id => (uses("fruit")(id) && !(has("fruit3")(id) && CLUES.savoury.fit(id) === true)) || (uses("trop", "fruit")(id) && (CLUES.savoury.fit(id) === true ? "maybe" : true)), says: ["Made with fruit.", "Something fruity."] },
  dairy: { group: "has", fit: uses("milk", "fine"), says: ["With milk, butter or cheese in it.", "Made with something from the dairy."] },
  flour: { group: "has", fit: uses("flour"), says: ["Something made with flour."] },
  chocolate: { group: "has", fit: id => factsOf(id).parts.has("sweet4") || factsOf(id).parts.has("sweet5"), says: ["Chocolate has to be involved."] },
  coffee: { group: "has", fit: id => (has("decaf")(id) ? "maybe" : uses("bean", "tea")(id)), says: ["Coffee or tea in it, to wake me up."] },
  chicken: { group: "has", fit: uses("chick"), says: ["Chicken, please.", "There has to be chicken in it."] },
  cream: { group: "has", fit: has("cream"), says: ["With whipped cream.", "I'd like whipped cream on it, or in it."] },
  cheese: { group: "part", fit: has("milk4", "milk5", "fine1", "fine2", "fine3", "fine4"), says: ["With cheese.", "There should be cheese."] },
  tomato: { group: "part", fit: has("salad4"), says: ["With tomato in it."] },
  potato: { group: "part", fit: has("root4"), says: ["Potatoes, in any form."] },
  carrot: { group: "part", fit: has("root3"), says: ["Made with carrot."] },
  onion: { group: "part", fit: has("root2"), says: ["With onion in it."] },
  bready: { group: "part", fit: nearly(has("bread", "buns", "baguette", "bagel"), "steambuns", "naan", "spicebuns", "softtortilla"), says: ["With bread, a bun or a bagel."] },
  pastry: { group: "part", fit: nearly(has("pastry"), "choux", "mushpie", "fishpie", "lemontart", "oniontart", "limepie", "samosas"), says: ["Made with pastry."] },
  pasta: { group: "part", fit: has("pasta"), says: ["Pasta, please."] },
  bacon: { group: "part", fit: has("meat1"), says: ["With bacon."] },
  beef: { group: "part", fit: has("meat3", "meat4"), says: ["Made with beef."] },
  lettuce: { group: "part", fit: has("salad1", "salad2"), says: ["With some lettuce in it."] },
  strawberry: { group: "part", fit: has("fruit2"), says: ["Made with strawberries."] },
  banana: { group: "part", fit: has("fruit4"), says: ["With banana."] },
  tealeaf: { group: "part", fit: uses("tea"), says: ["Made with tea."] },
  vanilla: { group: "flavour", fit: has("syr1"), says: ["A shot of vanilla in it."] },
  caramel: { group: "flavour", fit: has("syr2", "caramel"), says: ["Made with caramel."] },
  hazelnut: { group: "flavour", fit: has("syr3"), says: ["Hazelnut flavour."] },
  peppermint: { group: "flavour", fit: id => has("syr4")(id) || (has("green2")(id) ? "maybe" : false), says: ["Tasting of peppermint."] },
  bigcoffee: { group: "size", fit: has("xlcoffee"), says: ["The biggest coffee you do.", "It's going to be a long day. XL, please."] },
  decaf: { group: "size", fit: has("decaf"), says: ["Decaf, or I'll never sleep."] },
  smoky: { group: "way", fit: nearly(cooked("d-smoker"), "teasalmon"), says: ["Something smoky.", "From the smoker."] },
  slow: { group: "way", fit: nearly(cooked("d-slow"), "brisket"), says: ["Something cooked low and slow."] },
  stand: { group: "way", fit: id => RECIPE_FOR[id]?.via === "glass3", says: ["Something fit for a cake stand."] },
  built: { group: "way", fit: id => RECIPE_FOR[id]?.via === "d-chef", says: ["Something put together with care on the chef's counter."] },
  spice: { group: "has", fit: uses("spice"), says: ["Made with chilli, ginger, garlic or a spice blend.", "Something from the spice rack."] },
  rice: { group: "has", fit: nearly(uses("rice"), "sushi"), says: ["Rice or noodles in it."] },
  mushroom: { group: "has", fit: uses("mush"), says: ["There have to be mushrooms."] },
  nut: { group: "has", fit: nearly(uses("nut"), "syr3"), says: ["Made with nuts or honey."] },
  nodairy: { group: "lacks", fit: without("milk", "fine"), says: ["No milk, butter or cheese.", "No dairy, please."] },
  noegg: { group: "lacks", fit: without("egg"), says: ["No egg in it at all.", "I can't have egg."] },
  noflour: { group: "lacks", fit: without("flour"), says: ["Nothing made with flour.", "No flour for me."] },
  vegetarian: { group: "lacks", fit: without("meat", "chick", "cured", "fish"), says: ["No meat and no fish."] },
  nosugar: { group: "lacks", fit: without("sweet", "syr"), says: ["No added sugar, syrup or chocolate."] },
  baked: { group: "way", fit: cooked("d-oven", "d-clay"), says: ["Something the oven had a part in.", "Baked, or made with something baked."] },
  nooven: { group: "way", fit: id => !cooked("d-oven", "d-clay")(id), says: ["Nothing that's been near an oven.", "No baking involved."] },
  fried: { group: "way", fit: cooked("d-pan", "d-fryer", "d-wok"), says: ["Something from the frying pan, wok or fryer."] },
  nofry: { group: "way", fit: id => !cooked("d-pan", "d-fryer", "d-wok")(id), says: ["Nothing fried."] },
  pot: { group: "way", fit: cooked("d-pot"), says: ["Something that simmered in a pot."] },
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
const NOT_A_DISH = new Set(["bean4", "egg4", "corn3"]);
export const isDish = (id: string): boolean => !!ITEMS[id]?.serve && !NOT_A_DISH.has(id);

export const fits = (clue: string, dish: string): boolean => CLUES[clue].fit(dish) !== false;
export const fitsAll = (clues: string[], dish: string): boolean => clues.every(c => fits(c, dish));

/** At most this many dishes on the menu may fit every clue. */
export const MOST_ANSWERS = 6;

/**
 * Three clues that are plainly true of `dish`, or four when the menu is too long for three. Each one rules something out, at least one
 * needs a look at the recipe, and only a few dishes on the menu satisfy them all.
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
    if (chosen.length === most && left.length <= MOST_ANSWERS && chosen.some(c => ["has", "lacks", "way", "size", "flavour", "part"].includes(CLUES[c].group))) {
      const rank = ["form", "size", "heat", "taste", "bite", "flavour", "part", "has", "way", "lacks"];
      return chosen.sort((a, b) => rank.indexOf(CLUES[a].group) - rank.indexOf(CLUES[b].group));
    }
  }
  return null;
}
