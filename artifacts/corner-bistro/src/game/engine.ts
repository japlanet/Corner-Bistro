// The rules, as pure functions: each takes a state and returns a new one plus
// the events that happened, which the screen turns into sound and movement.
// Nothing spoils or expires. The only clock is the one that brings energy back, and
// the time is always passed in.
import { CHAINS, DEVICES, FAVOURITES, FOODS, GENS, ITEMS, NAMES, RECIPE_FOR, chainFrom, recipeWith, deviceMatches, effort, PUZZLE_DISHES, isVessel, newAt, nextInChain, orderedFrom, related, unlockLevel } from "./content.ts";
import type { Recipe } from "./content.ts";
import { fits, fitsAll, isDish, writeRiddle } from "./riddles.ts";

export const COLS = 7;
export const ROWS = 9;
export const CELLS = COLS * ROWS;
export const MAX_GEN_LEVEL = 9;
export const START_STORAGE = 8;
export const MAX_STORAGE = 40;
export const START_TABLES = 3;
export const MAX_TABLES = 5;

export interface Piece {
  /** Unique, so the screen can animate a piece as it moves. */
  uid: number;
  id: string;
  /** Board puzzles only: 1 frozen, 2 hidden. */
  ice?: 1 | 2;
  /** Devices and mixing bowls: what has been put in so far. */
  hold?: string[];
  /** Devices: what is cooking (or done and waiting for a free square). */
  cook?: string;
  /** Devices: a fresh number for each batch, so the progress bar restarts with it. */
  batch?: number;
}

export interface Order {
  uid: number;
  person: number;
  /** For a riddle: the one dish the player has settled on, or nothing yet. */
  items: string[];
  /** A craving instead of a named dish: keys of CLUES in riddles.ts. */
  riddle?: string[];
}

export interface GameState {
  v: 4;
  board: (Piece | null)[];
  storage: Piece[];
  storageCap: number;
  tables: number;
  coins: number;
  level: number;
  /** Customers this level has in all, and how many of them have yet to come in. */
  guests: number;
  waiting: number;
  /** The doors are open. Between levels they stay shut until the player opens up. */
  open: boolean;
  /** Energy at the time `energyAt`; more has come back since. Gifts can take it past the cap. */
  energy: number;
  energyAt: number;
  /** The player has been told about energy. */
  energyShown?: boolean;
  orders: Order[];
  genLevel: Record<string, number>;
  /** Generator → the one chain it is set to produce, if the player picked one. */
  focus: Record<string, string>;
  /** Devices for which a second one has been bought. */
  extra: string[];
  seen: string[];
  served: number;
  /** The last few dishes ordered, so new customers vary. */
  recent: string[];
  /** Dishes just won or unlocked: somebody orders each of these soon. */
  justWon: string[];
  /** Things in the shop the player could afford when last looking, so the red dot only marks news. */
  shopSeen: string[];
  binned: Piece | null;
  /** How often each person has been served. */
  visits: Record<number, number>;
  /** Secret dishes that have been asked for, by place in FAVOURITES. */
  secrets: Record<number, Secret>;
  /** Board puzzles by level: solved ones, and any left half done. */
  puzzles: Record<number, { done?: boolean; board?: (Piece | null)[]; past?: (Piece | null)[][] }>;
  /** Highest level whose puzzle the player has been shown. */
  puzzleSeen: number;
  /** Café looks owned besides the first, and the one showing ("" is the first). */
  looks: string[];
  look: string;
  /** New orders until the next riddle. */
  riddleIn: number;
  /** The player has been told about cake stands. */
  standShown?: boolean;
  /** Dishes from an earlier version that the player had already, though their level now comes later. */
  kept?: string[];
  nextUid: number;
}

export interface Secret {
  /** Steps worked out so far; equal to the number of steps when solved. */
  step: number;
  /** Everything tried, newest first. */
  tries: Try[];
  /** Revealed on request for the current step: ingredient ids, or the way it is cooked. */
  hints: string[];
}

export interface Try {
  step: number;
  foods: string[];
  via: string;
  /** How many of the foods belong in this step, belong only in the other step, or are near relatives of one that belongs. */
  right: number;
  elsewhere: number;
  close: number;
  viaRight: boolean;
}

export type GameEvent =
  | { t: "spawn"; uid: number; from: number; to: number }
  | { t: "merge" | "combine"; uid: number; at: number; id: string }
  | { t: "insert"; at: number; id: string }
  | { t: "pour"; uid: number; at: number; id: string }
  | { t: "cook"; at: number }
  | { t: "cooked"; uid: number; from: number; to: number; id: string }
  | { t: "new"; id: string }
  | { t: "full" }
  | { t: "nope" }
  | { t: "move" }
  | { t: "bin" }
  | { t: "store" }
  | { t: "serve"; coins: number; order: number }
  | { t: "level"; level: number; unlocked: string[]; dishes: string[]; coins: number; energy: number; stored: string[] }
  | { t: "open" }
  /** No energy left for a stall. */
  | { t: "tired" }
  | { t: "buy"; stored?: string }
  | { t: "refuse"; at: number; device: string; food: string }
  /** These go together, but not until a later level. */
  | { t: "later"; id: string; level: number }
  /** These two go together, on the prep station. */
  | { t: "together"; a: string; b: string }
  | { t: "sold"; id: string; coins: number }
  | { t: "thaw"; at: number }
  | { t: "regular"; fav: number }
  | { t: "riddle"; person: number; dish: string; clues: string[]; fits: boolean[]; coins: number; energy: number; better: string[] }
  | { t: "tried"; right: boolean }
  | { t: "solved"; fav: number; step: number; done: boolean; coins: number; energy: number };

export interface Result {
  state: GameState;
  events: GameEvent[];
}
export type Rng = () => number;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const clone = (s: GameState): GameState => structuredClone(s);
const none = (state: GameState, ...events: GameEvent[]): Result => ({ state, events });

// -- energy: each ingredient from a stall takes one --
/** It comes back by itself up to here. */
export const ENERGY_CAP = 100;
/** Time for one to come back. */
export const ENERGY_MS = 60_000;
/** Below this the counter asks for attention. */
export const ENERGY_LOW = 15;
/** What each way of earning it gives. */
export const ENERGY_FOR = { puzzle: 15, secretStep: 5, secretDone: 10, riddle: 5 };
/** The gift for finishing a level: about half of what a careful cook will use in the next one. The rest is there to be earned. */
export const energyGift = (level: number): number => 4 * guestsFor(level) - 4;
/** What finishing this level gives now: enough to fill up, and never less than half, so that saving up is not a waste. */
export const giftNow = (s: GameState, now: number = Date.now()): number => {
  const all = energyGift(s.level + 1);
  return Math.max(Math.ceil(all / 2), Math.min(all, ENERGY_CAP - energyNow(s, now)));
};

/** Energy now, with what has come back since it was last written down. */
export function energyNow(s: GameState, now: number = Date.now()): number {
  return s.energy >= ENERGY_CAP ? s.energy : Math.min(ENERGY_CAP, s.energy + Math.floor(Math.max(0, now - s.energyAt) / ENERGY_MS));
}
/** Milliseconds until it is full, or 0. */
export function energyFullIn(s: GameState, now: number = Date.now()): number {
  return s.energy >= ENERGY_CAP ? 0 : Math.max(0, (ENERGY_CAP - s.energy) * ENERGY_MS - Math.max(0, now - s.energyAt));
}
/** Add or use energy. Part of a minute already waited still counts. Changes `s` in place. */
function addEnergy(s: GameState, amount: number, now: number) {
  const have = energyNow(s, now);
  // Full, or a clock that was put back: start counting from now.
  s.energyAt = have >= ENERGY_CAP || now < s.energyAt ? now : s.energyAt + (have - s.energy) * ENERGY_MS;
  s.energy = have + amount;
}
/** Energy won in a game. */
export function gainEnergy(state: GameState, amount: number, now: number = Date.now()): Result {
  const s = clone(state);
  addEnergy(s, amount, now);
  return none(s);
}

/** Nearest free square to `from`, or -1. */
export function nearestEmpty(board: (Piece | null)[], from: number): number {
  const r0 = Math.floor(from / COLS);
  const c0 = from % COLS;
  let best = -1;
  let bestD = Infinity;
  for (let i = 0; i < CELLS; i++) {
    if (board[i]) continue;
    const d = (Math.floor(i / COLS) - r0) ** 2 + ((i % COLS) - c0) ** 2;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

function discover(s: GameState, id: string, events: GameEvent[]) {
  if (ITEMS[id].kind === "food" && !s.seen.includes(id)) {
    s.seen.push(id);
    events.push({ t: "new", id });
  }
}

/** Is this food's recipe known? Secret dishes and puzzle recipes are not, until solved. */
export function isKnown(s: GameState, id: string): boolean {
  const secret = ITEMS[id].secret;
  if (ITEMS[id].puzzle) return !!s.puzzles[ITEMS[id].puzzle]?.done;
  return !secret || (s.secrets[secret.of]?.step ?? 0) > secret.step;
}

function make(s: GameState, id: string): Piece {
  const p: Piece = { uid: s.nextUid++, id };
  if (ITEMS[id].kind === "device") p.hold = [];
  return p;
}

/** Can this be cooked now? Its recipe is known and its level has come. */
export const canMake = (s: GameState, id: string): boolean => isKnown(s, id) && (unlockLevel(id) <= s.level || !!s.kept?.includes(id));
/** Can a customer order it now? */
export const onMenu = (s: GameState, id: string): boolean => ITEMS[id].serve && canMake(s, id) && (orderedFrom(id) <= s.level || !!s.kept?.includes(id));

/** Put a new fixture on the board, or in storage (even over its limit) when there is no room. True if it was stored. */
function placeFixture(s: GameState, id: string, near: number): boolean {
  const at = nearestEmpty(s.board, near);
  const piece = make(s, id);
  if (at >= 0) s.board[at] = piece;
  else s.storage.push(piece);
  return at < 0;
}

function pick<T>(list: T[], weight: (x: T) => number, rng: Rng): T {
  const total = list.reduce((n, x) => n + weight(x), 0);
  let roll = rng() * total;
  for (const x of list) {
    roll -= weight(x);
    if (roll < 0) return x;
  }
  return list[list.length - 1];
}

/** A mixing bowl with something in it already. */
const begun = (p: Piece | null): boolean => !!p?.hold?.length && isVessel(p.id);

/** Everything loose on the board and in storage. A bowl being filled is not free for anything else. */
export function stock(s: GameState): Record<string, number> {
  const have: Record<string, number> = {};
  for (const p of [...s.board, ...s.storage]) if (p && !begun(p)) have[p.id] = (have[p.id] ?? 0) + 1;
  return have;
}

export function orderReady(order: Order, have: Record<string, number>): boolean {
  return order.items.length > 0 && order.items.every(i => (have[i] ?? 0) >= order.items.filter(x => x === i).length);
}

/** What the waiting orders still call for. */
export interface Needs {
  /** Loose food that an order needs just as it is: how many, and for which order and dish. */
  keep: Map<string, { count: number; /** How many of those go into something else, rather than to the customer. */ parts: number; order: Order; dish: string }>;
  /** Ingredient chains still to be merged, and the furthest step needed of each. */
  chains: Map<string, number>;
  /** Those of them that what is lying about, once merged, would not cover. */
  short: Set<string>;
  /** Dishes, and parts of dishes, still to be made, bottles and bowls included. */
  make: Set<string>;
  /** How to make each of those, given what is there already. */
  plan: Map<string, Recipe>;
  /** Devices, bowls and stands that already hold part of one of those. */
  begun: Piece[];
}

/**
 * Everything in hand for these orders. Food already in the device it is wanted in is listed apart, as
 * "d-oven:dough", since it is of no use elsewhere; and a bowl with food in it as "glass2*", since it cannot be merged.
 */
export function larder(s: GameState, orders: Order[]): Record<string, number> {
  const have = stock(s);
  for (const p of needs(s, orders).begun)
    for (const key of [...p.hold!.map(i => `${p.id}:${i}`), ...(begun(p) ? [p.id + "*"] : [])]) have[key] = (have[key] ?? 0) + 1;
  return have;
}

/** Work through the orders, using up each piece of food once. Food waiting in the right device for a dish counts towards it. */
export function needs(s: GameState, orders: Order[] = s.orders): Needs {
  const loose = stock(s);
  const inside: Record<string, number> = {};
  for (const p of s.board) if (p?.cook) inside[p.cook] = (inside[p.cook] ?? 0) + 1;
  const started = s.board.filter(p => p?.hold?.length);
  const out: Needs = { keep: new Map(), chains: new Map(), short: new Set(), make: new Set(), plan: new Map(), begun: [] };
  /** Counted in first steps: each step is two of the one before. */
  const wants: Record<string, number> = {};
  const take = (id: string, order: Order, dish: string): boolean => {
    if (inside[id]) return !!inside[id]--;
    if (!loose[id]) return false;
    loose[id] -= 1;
    const old = out.keep.get(id);
    const part = id === dish ? 0 : 1;
    if (old) { old.count += 1; old.parts += part; }
    else out.keep.set(id, { count: 1, parts: part, order, dish });
    return true;
  };
  const visit = (id: string, order: Order, dish: string) => {
    if (take(id, order, dish)) return;
    const def = ITEMS[id];
    if (def.chain && !CHAINS[def.chain].gen) {
      // A bowl takes two bottles, and a bottle a bottle of milk.
      out.make.add(id);
      const from = def.tier! > 1 ? Array(2).fill(CHAINS[def.chain].items[def.tier! - 2]) : RECIPE_FOR[id].inputs;
      from.forEach(i => visit(i, order, dish));
    } else if (def.chain) {
      out.chains.set(def.chain, Math.max(def.tier!, out.chains.get(def.chain) ?? 0));
      wants[def.chain] = (wants[def.chain] ?? 0) + 2 ** (def.tier! - 1);
    }
    else {
      out.make.add(id);
      const recipe = recipeWith(id, loose, started as Piece[]);
      // Wanted twice: the first one had the pick of what is there.
      if (!out.plan.has(id)) out.plan.set(id, recipe);
      const { via, inputs } = recipe;
      // Of several, the one that is good for the fewest other dishes, then the fullest.
      const suits = started.filter(p => p!.id === via && p!.hold!.every(h => inputs.includes(h)));
      const ways = (p: Piece | null) => deviceMatches(p!.id, p!.hold!, x => canMake(s, x)).length;
      if (suits.length > 1) suits.sort((a, b) => ways(a) - ways(b) || b!.hold!.length - a!.hold!.length);
      const n = suits.length ? started.indexOf(suits[0]) : -1;
      const held = n < 0 ? [] : started[n]!.hold!;
      if (n >= 0) out.begun.push(...(started.splice(n, 1) as Piece[]));
      if (n < 0 && isVessel(via)) visit(via, order, dish);
      inputs.filter(i => !held.includes(i)).forEach(i => visit(i, order, dish));
    }
  };
  // Finished dishes first, so one espresso goes to whoever ordered an espresso.
  const rest = orders.flatMap(order => order.items.filter(i => !take(i, order, i)).map(i => ({ i, order })));
  for (const { i, order } of rest) visit(i, order, i);
  for (const [chain, tier] of out.chains) {
    const got = CHAINS[chain].items.slice(0, tier).reduce((n, i, t) => n + (loose[i] ?? 0) * 2 ** t, 0);
    if (got < wants[chain]) out.short.add(chain);
  }
  return out;
}

// ---------------------------------------------------------------------------
// New game and orders
// ---------------------------------------------------------------------------

export function newGame(rng: Rng = Math.random): GameState {
  const s: GameState = {
    v: 4,
    board: Array(CELLS).fill(null),
    storage: [],
    storageCap: START_STORAGE,
    tables: START_TABLES,
    coins: 0,
    level: 1,
    guests: guestsFor(1),
    waiting: guestsFor(1),
    open: true,
    energy: ENERGY_CAP,
    energyAt: 0,
    orders: [],
    genLevel: {},
    focus: {},
    extra: [],
    seen: [],
    served: 0,
    recent: [],
    justWon: [],
    shopSeen: [],
    binned: null,
    visits: {},
    secrets: {},
    puzzles: {},
    puzzleSeen: 1,
    looks: [],
    look: "",
    riddleIn: 1,
    nextUid: 1,
  };
  s.board[2 * COLS + 1] = make(s, "g-coffee");
  s.board[2 * COLS + 3] = make(s, "d-coffee");
  s.board[2 * COLS + 5] = make(s, "d-board");
  fillOrders(s, rng);
  return s;
}

/** How many customers a level has. */
export const guestsFor = (level: number): number => Math.min(12, 4 + Math.floor((level + 1) / 5));
/** How many of them have been served. */
export const servedHere = (s: GameState): number => s.guests - s.waiting - s.orders.length;

/** Most effort an order in this seat may ask for: seat 0 is always quick. */
function seatLimit(seat: number, level: number): [min: number, max: number] {
  if (seat === 0) return [0, Math.min(12, 5 + level)];
  if (seat % 2 === 1) return [3, Math.min(30, 8 + level * 2)];
  return [Math.min(10, 2 + level), Math.min(70, 14 + level * 3)];
}

/** The secret dish this person could ask for next, or -1: the second only once the first is solved. */
export function nextFavourite(s: GameState, person: number): number {
  return FAVOURITES.findIndex((f, i) => f.person === person && !s.secrets[i] && !FAVOURITES.slice(0, i).some((g, j) => g.person === person && (s.secrets[j]?.step ?? 0) < g.steps.length));
}

/** Never the same face twice in the room, and people whose secret dish is within reach drop in more. */
function nextPerson(s: GameState, rng: Rng): number {
  const here = new Set(s.orders.map(o => o.person));
  const free = NAMES.map((_, i) => i).filter(i => !here.has(i));
  const weight = (i: number) => {
    const next = nextFavourite(s, i);
    return next < 0 ? 1 : unlockLevel(FAVOURITES[next].dish) <= s.level + 1 ? 3 : 0.7;
  };
  return pick(free, weight, rng);
}

/** Riddles start once there are enough dishes to choose between. */
export const RIDDLE_LEVEL = 4;

/** Every dish the kitchen can turn out now. */
export const menuFor = (s: GameState): string[] => FOODS.filter(f => isDish(f.id) && onMenu(s, f.id)).map(f => f.id);

/** Every ingredient that goes into a food, as what stalls give and how far along it must be. */
const rawOf: Record<string, string[]> = {};
function raw(id: string): string[] {
  const { chain, tier } = ITEMS[id];
  if (chain && CHAINS[chain].gen) return [id];
  // A bowl is two bottles, and a stand two bowls.
  if (chain && tier! > 1) return [1, 2].flatMap(() => raw(CHAINS[chain].items[tier! - 2]));
  return (rawOf[id] ??= [...RECIPE_FOR[id].inputs, ...(isVessel(RECIPE_FOR[id].via) ? [RECIPE_FOR[id].via] : [])].flatMap(raw));
}
/** About how much energy a food takes from scratch, with the stalls as they are now. */
export function energyFor(s: GameState, id: string): number {
  return raw(id).reduce((sum, x) => {
    const { chain, tier } = ITEMS[x];
    const odds = GEN_ODDS[(s.genLevel[CHAINS[chain!].gen!] ?? 1) - 1];
    // Each step is worth two of the one before.
    const each = odds.reduce((n, o, i) => n + o * 2 ** Math.min(i, furthest(chain!), tier! - 1), 0);
    return sum + 2 ** (tier! - 1) / each;
  }, 0);
}
/** Nobody orders anything that would take more than this: better stalls bring the big dishes within reach. */
export const MOST_ENERGY = 30;
export const tooBig = (s: GameState, id: string): boolean => energyFor(s, id) > MOST_ENERGY;

function makeOrder(s: GameState, seat: number, rng: Rng, avoid: string[] = []): Order {
  const [min, max] = seatLimit(seat, s.level);
  const taken = new Set([...s.orders.flatMap(o => o.items), ...avoid]);
  const cheap = (id: string) => !tooBig(s, id);
  const all = FOODS.filter(f => onMenu(s, f.id) && effort(f.id) <= max && cheap(f.id));
  const fresh = all.filter(f => !taken.has(f.id));
  const base = fresh.length ? fresh : all;
  const inRange = base.filter(f => effort(f.id) >= min);
  const pool = inRange.length ? inRange : base;
  // There are far more coffees than anything else, so each one comes up less.
  const coffees = new Set(pool.filter(f => f.shelf === "coffee").map(f => f.id));
  const drinks = Math.min(1, (0.3 * (pool.length - coffees.size)) / Math.max(1, coffees.size));
  const weight = (f: { id: string }) =>
    (s.recent.includes(f.id) ? 0.15 : 1) * (coffees.has(f.id) ? drinks : 1) * (s.level > 1 && orderedFrom(f.id) >= s.level - 1 ? 2.5 : 1) * (s.seen.includes(f.id) ? 1 : 1.6);
  const person = nextPerson(s, rng);
  // Something new is ordered by name before long, so that winning it means something.
  const news = s.justWon.find(id => canMake(s, id) && !taken.has(id) && effort(id) <= max && cheap(id));
  // Regulars often have the dish you worked out for them.
  const usual = FAVOURITES.filter(f => f.person === person && onMenu(s, f.dish) && !taken.has(f.dish) && effort(f.dish) <= max && cheap(f.dish)).map(f => f.dish);
  const first = news ? news : usual.length && rng() < 0.4 ? usual[Math.floor(rng() * usual.length)] : pick(pool, weight, rng).id;
  // Now and then a craving instead of a name. Never the first table, which always has something simple.
  if (news) s.justWon = s.justWon.filter(id => id !== news);
  else if (s.level >= RIDDLE_LEVEL && seat > 0 && !s.orders.some(o => o.riddle) && --s.riddleIn <= 0) {
    const ideas = pool.filter(f => isDish(f.id));
    const about = isDish(first) ? first : ideas.length ? pick(ideas, weight, rng).id : "latte";
    const riddle = writeRiddle(about, menuFor(s), rng);
    s.riddleIn = riddle ? 4 + Math.floor(rng() * 3) : 1;
    if (riddle) return { uid: s.nextUid++, person, items: [], riddle };
  }
  const items = [first];
  const most = seat === 0 || s.level < 3 ? 1 : seat % 2 === 1 || s.level < 8 ? 2 : 3;
  while (items.length < most && rng() < 0.6) {
    const left = max - items.reduce((n, i) => n + effort(i), 0);
    const spent = items.reduce((n, i) => n + energyFor(s, i), 0);
    const more = fresh.filter(f => !items.includes(f.id) && effort(f.id) <= left && spent + energyFor(s, f.id) <= MOST_ENERGY);
    if (!more.length) break;
    items.push(pick(more, weight, rng).id);
  }
  s.recent = [...s.recent, ...items].slice(-Math.min(30, 6 + s.level));
  return { uid: s.nextUid++, person, items };
}
export const PEOPLE = NAMES.length;

/** Seat this level's next customers at any empty tables. Changes `s` in place. */
export function fillOrders(s: GameState, rng: Rng) {
  while (s.open && s.waiting > 0 && s.orders.length < s.tables) {
    s.orders.push(makeOrder(s, s.orders.length, rng));
    s.waiting -= 1;
  }
}

/** Let this level's customers in. */
export function openDoors(state: GameState, rng: Rng = Math.random): Result {
  if (state.open) return none(state);
  const s = clone(state);
  s.open = true;
  fillOrders(s, rng);
  return none(s, { t: "open" });
}

export function orderReward(order: Order): { coins: number } {
  const total = order.items.reduce((n, i) => n + effort(i), 0);
  const special = order.items.reduce((n, i) => n + (ITEMS[i].secret || ITEMS[i].puzzle ? effort(i) : 0), 0);
  return { coins: 5 + Math.round(total * 1.3 + special * 0.7) + (order.items.length - 1) * 3 };
}

/** What a riddle pays for this dish: half for a miss, one and a half times plus a tip when every clue fits. */
export function riddleReward(clues: string[], dish: string): { coins: number } {
  const base = orderReward({ uid: 0, person: 0, items: [dish] });
  const share = clues.filter(c => fits(c, dish)).length / clues.length;
  return { coins: share === 1 ? Math.round(base.coins * 1.5) + 12 : Math.round(base.coins * (0.5 + share / 2)) };
}

/** Settle on a dish for a riddle, or change your mind. */
export function chooseDish(state: GameState, uid: number, dish: string | null): Result {
  const seat = state.orders.findIndex(o => o.uid === uid && o.riddle);
  if (seat < 0 || (dish && !menuFor(state).includes(dish))) return none(state, { t: "nope" });
  const s = clone(state);
  s.orders[seat].items = dish ? [dish] : [];
  return none(s, { t: "move" });
}

/** Times someone is served before they ask for their secret dish. */
export const VISITS_TO_ASK = 3;
/** The second favourite takes as many visits again. */
export const visitsToAsk = (fav: number): number => (fav < NAMES.length ? 1 : 2) * VISITS_TO_ASK;

/** Send a customer off with a different order. Free, as often as you like. */
export function swapOrder(state: GameState, uid: number, rng: Rng = Math.random): Result {
  const seat = state.orders.findIndex(o => o.uid === uid);
  if (seat < 0) return none(state);
  const s = clone(state);
  const [old] = s.orders.splice(seat, 1);
  s.orders.splice(seat, 0, makeOrder(s, seat, rng, old.items));
  return none(s, { t: "move" });
}

export function serve(state: GameState, uid: number, rng: Rng = Math.random, now: number = Date.now()): Result {
  const seat = state.orders.findIndex(o => o.uid === uid);
  if (seat < 0 || !orderReady(state.orders[seat], stock(state))) return none(state, { t: "nope" });
  const s = clone(state);
  const events: GameEvent[] = [];
  const order = s.orders[seat];
  for (const item of order.items) {
    const at = s.board.findIndex(p => p?.id === item);
    if (at >= 0) s.board[at] = null;
    else s.storage.splice(s.storage.findIndex(p => p.id === item), 1);
  }
  const reward = order.riddle ? riddleReward(order.riddle, order.items[0]) : orderReward(order);
  s.coins += reward.coins;
  s.served += 1;
  events.push({ t: "serve", ...reward, order: uid });
  if (order.riddle) {
    const clues = order.riddle;
    const dish = order.items[0];
    const energy = fitsAll(clues, dish) ? ENERGY_FOR.riddle : 0;
    if (energy) addEnergy(s, energy, now);
    const better = energy ? [] : menuFor(s).filter(d => fitsAll(clues, d)).sort((a, b) => effort(a) - effort(b)).slice(0, 3);
    events.push({ t: "riddle", person: order.person, dish, clues, fits: clues.map(c => fits(c, dish)), coins: reward.coins, energy, better });
  }
  // The next customer takes the seat. When the last one has gone the level is done, and the doors shut.
  s.orders.splice(seat, 1);
  if (s.waiting > 0) {
    s.orders.splice(seat, 0, makeOrder(s, seat, rng, order.items));
    s.waiting -= 1;
  } else if (!s.orders.length) {
    const energy = giftNow(s, now);
    s.level += 1;
    s.open = false;
    s.guests = s.waiting = guestsFor(s.level);
    const unlocked: string[] = [];
    const stored: string[] = [];
    for (const f of [...GENS, ...DEVICES]) {
      if (f.level !== s.level) continue;
      if (placeFixture(s, f.id, 3 * COLS + 3)) stored.push(f.id);
      unlocked.push(f.id);
    }
    const coins = 20 + s.level * 5;
    s.coins += coins;
    const dishes = newAt(s.level).filter(id => !s.kept?.includes(id));
    // Two of them are asked for by name soon. More would crowd out the riddles; the rest come up often anyway while they are new.
    const first = dishes.filter(id => !tooBig(s, id)).sort(() => rng() - 0.5).slice(0, 2);
    // Dishes that were won are at the front, and stay.
    s.justWon = [...s.justWon, ...first].slice(0, 12);
    addEnergy(s, energy, now);
    events.push({ t: "level", level: s.level, unlocked, dishes, coins, energy, stored });
  }
  s.visits[order.person] = (s.visits[order.person] ?? 0) + 1;
  // One newcomer at a time, whoever has been in most; never a dish that cannot be made yet.
  const asks = NAMES.map((_, person) => ({ person, fav: nextFavourite(s, person) }))
    .filter(({ person, fav }) => fav >= 0 && (s.visits[person] ?? 0) >= visitsToAsk(fav) && unlockLevel(FAVOURITES[fav].dish) <= s.level)
    .sort((a, b) => s.visits[b.person] - s.visits[a.person])[0]?.fav;
  if (asks !== undefined) {
    s.secrets[asks] = { step: 0, tries: [], hints: [] };
    events.push({ t: "regular", fav: asks });
  }
  return { state: s, events };
}

// ---------------------------------------------------------------------------
// Board actions
// ---------------------------------------------------------------------------

/** Chance of each step (1, 2, 3, ...) by generator level. */
export const GEN_ODDS: number[][] = [
  [0.7, 0.3],
  [0.45, 0.35, 0.2],
  [0.25, 0.35, 0.3, 0.1],
  [0.1, 0.25, 0.35, 0.2, 0.1],
  [0, 0.15, 0.35, 0.3, 0.15, 0.05],
  [0, 0.05, 0.25, 0.35, 0.25, 0.1],
  [0, 0, 0.15, 0.3, 0.35, 0.2],
  [0, 0, 0.05, 0.25, 0.35, 0.25, 0.1],
  [0, 0, 0, 0.2, 0.35, 0.3, 0.15],
];

/** The furthest step a generator can give, counting from 0: never the last of a longer chain, which is always yours to merge. */
const furthest = (chain: string): number => Math.max(1, CHAINS[chain].items.length - 2);
/** Which steps of a chain a generator of this level can give. */
export const givesSteps = (chain: string, level: number): number[] =>
  [...new Set(GEN_ODDS[level - 1].flatMap((odds, i) => (odds ? [Math.min(i, furthest(chain))] : [])))];

export function tapGenerator(state: GameState, at: number, rng: Rng = Math.random, now: number = Date.now()): Result {
  const gen = GENS.find(g => g.id === state.board[at]?.id);
  if (!gen) return none(state);
  const to = nearestEmpty(state.board, at);
  if (to < 0) return none(state, { t: "full" });
  // A clock that was put back must not stop energy coming back.
  if (energyNow(state, now) < 1) return none(now < state.energyAt ? { ...state, energyAt: now } : state, { t: "tired" });
  const s = clone(state);
  addEnergy(s, -1, now);
  // Lean towards what the waiting customers need, so tapping is rarely wasted.
  const { chains: needed, short } = needs(s);
  const lean = rng() < 0.8;
  let chains = gen.chains.filter(c => chainFrom(c) <= s.level);
  if (!chains.length) chains = gen.chains;
  if (s.focus[gen.id]) chains = [s.focus[gen.id]];
  else {
    const useful = chains.filter(c => needed.has(c));
    // Not more of what only needs merging, while something else is still missing.
    const missing = useful.filter(c => short.has(c));
    if (useful.length && lean) chains = missing.length ? missing : useful;
  }
  const chain = chains[Math.floor(rng() * chains.length)];
  const items = CHAINS[chain].items;
  const odds = GEN_ODDS[(s.genLevel[gen.id] ?? 1) - 1];
  const tier = Math.min(pick(odds.map((_, i) => i), i => odds[i], rng), furthest(chain), lean ? (needed.get(chain) ?? 9) - 1 : 9);
  const piece = make(s, items[tier]);
  s.board[to] = piece;
  const events: GameEvent[] = [{ t: "spawn", uid: piece.uid, from: at, to }];
  discover(s, piece.id, events);
  return { state: s, events };
}

export type DropKind = "move" | "swap" | "merge" | "insert" | "refuse" | "none";

/** Can this food go in this bowl, with what is in it already? */
export const fitsIn = (bowl: Piece, food: string, knows: (id: string) => boolean): boolean => deviceMatches(bowl.id, [...(bowl.hold ?? []), food], knows).length > 0;

/** What two matching pieces make. Bowls with food in them stay as they are, and nothing makes a cake stand before there are cakes for it. */
function mergesTo(s: GameState, a: Piece, b: Piece): string | null {
  const next = nextInChain(a.id);
  return next && !begun(a) && !begun(b) && (!ITEMS[next].tool || canMake(s, next)) ? next : null;
}

/**
 * Should this recipe start by itself, or wait in case more goes in? A latte is also the start of a vanilla latte.
 * It starts when nothing bigger could come of it, or when this is what is wanted and nothing bigger is.
 */
export function startsAlone(exact: Recipe, all: Recipe[], wanted: () => Set<string>): boolean {
  const bigger = all.filter(r => r.inputs.length > exact.inputs.length);
  if (!bigger.length) return true;
  const want = wanted();
  return want.has(exact.out) && !bigger.some(r => want.has(r.out));
}

/** What a device, bowl or stand that is waiting for more could make as it is. */
export function readyIn(p: Piece | null, knows: (id: string) => boolean): string | null {
  return p?.hold?.length && !p.cook ? deviceMatches(p.id, p.hold, knows).find(r => r.inputs.length === p.hold!.length)?.out ?? null : null;
}

/** Set a device going, or turn a full bowl into what was mixed in it. Changes `s` in place. */
function begin(s: GameState, at: number, out: string, events: GameEvent[]) {
  const device = s.board[at]!;
  if (isVessel(device.id)) {
    // Mixed on the spot, and the bowl is used up.
    const piece = make(s, out);
    s.board[at] = piece;
    events.push({ t: "combine", uid: piece.uid, at, id: out });
    discover(s, out, events);
    return;
  }
  device.hold = [];
  device.cook = out;
  device.batch = s.nextUid++;
  events.push({ t: "cook", at });
}

/** Make what is in here as it is, without adding anything. */
export function start(state: GameState, at: number): Result {
  const out = readyIn(state.board[at], id => canMake(state, id));
  if (!out) return none(state);
  const s = clone(state);
  const events: GameEvent[] = [];
  begin(s, at, out, events);
  return { state: s, events };
}

/** What dropping the piece at `from` onto `to` would do. Also used to light up targets while dragging. */
export function dropKind(s: GameState, from: number, to: number): DropKind {
  const a = s.board[from];
  const b = s.board[to];
  if (!a || from === to) return "none";
  if (!b) return "move";
  if (a.id === b.id && mergesTo(s, a, b)) return "merge";
  if (ITEMS[a.id].kind === "food") {
    // A bowl can also be brought to the food.
    if (isVessel(a.id) && ITEMS[b.id].kind === "food" && fitsIn(a, b.id, id => canMake(s, id))) return "insert";
    if (ITEMS[b.id].kind === "device" || (isVessel(b.id) && !isVessel(a.id))) {
      const contents = b.cook ? [] : b.hold ?? [];
      return deviceMatches(b.id, [...contents, a.id], id => canMake(s, id)).length ? "insert" : "refuse";
    }
  }
  return "swap";
}

export function drop(state: GameState, from: number, to: number): Result {
  const kind = dropKind(state, from, to);
  if (kind === "none") return none(state);
  if (kind === "refuse") return none(state, { t: "refuse", at: to, device: state.board[to]!.id, food: state.board[from]!.id });
  let s = clone(state);
  const events: GameEvent[] = [];
  const a = s.board[from]!;
  const b = s.board[to];
  if (kind === "move" || kind === "swap") {
    s.board[to] = a;
    s.board[from] = b;
    events.push({ t: "move" });
    const later = b && a.id === b.id && !begun(a) && !begun(b) ? nextInChain(a.id) : null;
    if (later) events.push({ t: "later", id: later, level: unlockLevel(later) });
    // Food dropped on food it goes with: say where that is done.
    else if (b && deviceMatches("d-board", [a.id, b.id], id => canMake(s, id)).length) events.push({ t: "together", a: a.id, b: b.id });
  } else if (kind === "merge") {
    const id = nextInChain(a.id)!;
    const piece = make(s, id);
    s.board[from] = null;
    s.board[to] = piece;
    events.push({ t: kind, uid: piece.uid, at: to, id });
    discover(s, id, events);
  } else {
    s.board[from] = null;
    if (b!.cook) {
      // Still sizzling: finish that first. The square just vacated guarantees room.
      const done = finishCooking(s, to);
      s = clone(done.state);
      events.push(...done.events);
    }
    // Whichever was dragged, the bowl ends up where the drag ended.
    const scoop = isVessel(a.id);
    const food = scoop ? b!.id : a.id;
    if (scoop) s.board[to] = a;
    const device = s.board[to]!;
    device.hold = [...(device.hold ?? []), food];
    events.push({ t: "insert", at: to, id: food });
    const all = deviceMatches(device.id, device.hold, id => canMake(s, id));
    const match = all.find(r => r.inputs.length === device.hold!.length);
    if (match && startsAlone(match, all, () => needs(state).make)) begin(s, to, match.out, events);
  }
  return { state: s, events };
}

/** The food in a device is ready: put it on a free square, or keep it inside until there is one. */
export function finishCooking(state: GameState, at: number): Result {
  const id = state.board[at]?.cook;
  if (!id) return none(state);
  const to = nearestEmpty(state.board, at);
  if (to < 0) return none(state, { t: "full" });
  const s = clone(state);
  const device = s.board[at]!;
  delete device.cook;
  delete device.batch;
  const piece = make(s, id);
  s.board[to] = piece;
  const events: GameEvent[] = [{ t: "cooked", uid: piece.uid, from: at, to, id }];
  discover(s, id, events);
  return { state: s, events };
}

/** Can this be emptied out, to leave a bottle? */
export const canPour = (s: GameState, id: string): boolean => RECIPE_FOR.glass1.inputs[0] === id && canMake(s, "glass1");

/** Pour a bottle of milk away and keep the bottle. */
export function pourOut(state: GameState, at: number): Result {
  if (!state.board[at] || !canPour(state, state.board[at]!.id)) return none(state, { t: "nope" });
  const s = clone(state);
  const piece = make(s, "glass1");
  s.board[at] = piece;
  const events: GameEvent[] = [{ t: "pour", uid: piece.uid, at, id: piece.id }];
  discover(s, piece.id, events);
  return { state: s, events };
}

/** Take everything back out of a device or bowl, as far as there is room. */
export function emptyDevice(state: GameState, at: number): Result {
  if (!state.board[at]?.hold?.length) return none(state);
  const s = clone(state);
  const events: GameEvent[] = [];
  const device = s.board[at]!;
  while (device.hold!.length) {
    const to = nearestEmpty(s.board, at);
    if (to < 0) {
      events.push({ t: "full" });
      break;
    }
    const piece = make(s, device.hold!.pop()!);
    s.board[to] = piece;
    events.push({ t: "spawn", uid: piece.uid, from: at, to });
  }
  return { state: s, events };
}

/** What a piece comes apart into: two of the step below. */
export function parts(id: string): [string, string] | null {
  const { chain, tier } = ITEMS[id];
  return chain && tier! > 1 ? [CHAINS[chain].items[tier! - 2], CHAINS[chain].items[tier! - 2]] : null;
}

/** Undo a merge. */
export function split(state: GameState, at: number): Result {
  const into = state.board[at] && !state.board[at]!.hold?.length ? parts(state.board[at]!.id) : null;
  if (!into) return none(state);
  const to = nearestEmpty(state.board, at);
  if (to < 0) return none(state, { t: "full" });
  const s = clone(state);
  const events: GameEvent[] = [];
  s.board[at] = make(s, into[0]);
  const second = make(s, into[1]);
  s.board[to] = second;
  events.push({ t: "spawn", uid: second.uid, from: at, to });
  for (const id of new Set(into)) discover(s, id, events);
  return { state: s, events };
}

export function setFocus(state: GameState, gen: string, chain: string): GameState {
  const s = clone(state);
  if (chain) s.focus[gen] = chain;
  else delete s.focus[gen];
  return s;
}

// ---------------------------------------------------------------------------
// Storage and bin
// ---------------------------------------------------------------------------

export function store(state: GameState, at: number): Result {
  const p = state.board[at];
  if (!p) return none(state);
  if (state.storage.length >= state.storageCap || p.cook || p.hold?.length) return none(state, { t: "nope" });
  const s = clone(state);
  s.storage.push(s.board[at]!);
  s.board[at] = null;
  return none(s, { t: "store" });
}

export function unstore(state: GameState, index: number): Result {
  if (!state.storage[index]) return none(state);
  const to = nearestEmpty(state.board, 4 * COLS + 3);
  if (to < 0) return none(state, { t: "full" });
  const s = clone(state);
  s.board[to] = s.storage.splice(index, 1)[0];
  return none(s, { t: "store" });
}

/** Bring back from storage everything this order is waiting for, as far as there is room. */
export function fetchFor(state: GameState, uid: number): Result {
  let s = state;
  for (const id of shelved(state, state.orders.filter(o => o.uid === uid))) {
    const r = unstore(s, s.storage.findIndex(p => p.id === id));
    if (r.state === s) return s === state ? r : none(s, { t: "store" }, { t: "full" });
    s = r.state;
  }
  return s === state ? none(state) : none(s, { t: "store" });
}

/** What an order needs that is in storage and missing on the board, each piece listed: stalls and devices first, then ingredients. Finished dishes are served from there. */
export function shelved(s: GameState, orders: Order[] = s.orders): string[] {
  const { keep, chains, plan } = needs(s, orders);
  const count = (list: (Piece | null)[], id: string) => list.filter(p => p?.id === id && !begun(p)).length;
  const fixtures = new Set([...[...chains.keys()].map(c => CHAINS[c].gen!), ...[...plan.values()].map(r => r.via)]);
  return [
    ...[...fixtures].filter(id => !s.board.some(p => p?.id === id) && ITEMS[id] && ITEMS[id].kind !== "food" && count(s.storage, id)),
    ...[...keep].flatMap(([id, k]) => Array<string>(Math.min(count(s.storage, id), Math.max(0, k.parts - count(s.board, id)))).fill(id)),
  ];
}

const deviceCost = (id: string): number => 120 + DEVICES.find(d => d.id === id)!.level * 10;

/** Throw food away, or sell a second device for what it cost. Other equipment cannot be binned. */
export function bin(state: GameState, at: number): Result {
  const p = state.board[at];
  if (p && state.extra.includes(p.id) && !p.cook && !p.hold?.length) {
    const s = clone(state);
    const coins = deviceCost(p.id);
    s.board[at] = null;
    s.extra = s.extra.filter(x => x !== p.id);
    s.coins += coins;
    return none(s, { t: "sold", id: p.id, coins });
  }
  if (!p || ITEMS[p.id].kind !== "food") return none(state, { t: "nope" });
  const s = clone(state);
  s.binned = p;
  s.board[at] = null;
  return none(s, { t: "bin" });
}

export function undoBin(state: GameState): Result {
  if (!state.binned) return none(state);
  const to = nearestEmpty(state.board, CELLS - 1);
  if (to < 0) return none(state, { t: "full" });
  const s = clone(state);
  s.board[to] = s.binned;
  s.binned = null;
  return none(s, { t: "store" });
}

// ---------------------------------------------------------------------------
// Kitchen upgrades
// ---------------------------------------------------------------------------

export interface Upgrade {
  key: string;
  icon: string;
  name: string;
  detail: string;
  cost: number;
}

const GEN_COST = [50, 120, 260, 500, 800, 1200, 1600, 2000];

export function upgrades(s: GameState): Upgrade[] {
  const list: Upgrade[] = [];
  for (const g of GENS) {
    const lv = s.genLevel[g.id] ?? 1;
    if (g.level > s.level || lv >= MAX_GEN_LEVEL) continue;
    list.push({ key: `gen:${g.id}`, icon: g.id, name: `${g.name}, level ${lv + 1}`, detail: "Starts further along: less energy, fewer merges", cost: GEN_COST[lv - 1] });
  }
  if (s.storageCap < MAX_STORAGE)
    list.push({ key: "storage", icon: "storage", name: "Four more shelves", detail: `Storage grows to ${s.storageCap + 4}`, cost: 40 + (s.storageCap - START_STORAGE) * 15 });
  if (s.tables < MAX_TABLES)
    list.push({ key: "table", icon: "table", name: "Another table", detail: `${s.tables + 1} customers at a time`, cost: s.tables === 3 ? 150 : 400 });
  for (const d of DEVICES)
    if (d.level <= s.level && !s.extra.includes(d.id)) list.push({ key: `dev:${d.id}`, icon: d.id, name: `Second ${d.name.toLowerCase()}`, detail: "Can be sold back", cost: deviceCost(d.id) });
  return list;
}

/** Ways to redecorate the café. Purely for show. */
export const LOOKS = [
  { id: "garden", name: "Garden terrace", cost: 400 },
  { id: "seaside", name: "Harbour café", cost: 700 },
  { id: "evening", name: "City at night", cost: 1000 },
  { id: "winter", name: "Winter cabin", cost: 1400 },
];

/** Affordable things the player has not seen as affordable before. A second device is never news. */
export function shopNews(s: GameState): string[] {
  const offers = [...upgrades(s).filter(u => !u.key.startsWith("dev:")), ...LOOKS.filter(l => !s.looks.includes(l.id)).map(l => ({ key: "look:" + l.id, cost: l.cost }))];
  return offers.filter(o => o.cost <= s.coins).map(o => `${o.key}@${o.cost}`).filter(k => !s.shopSeen.includes(k));
}

/** Buy a look, or switch to one already owned ("" is the first). */
export function setLook(state: GameState, id: string): Result {
  const look = LOOKS.find(l => l.id === id);
  const owned = !id || state.looks.includes(id);
  if (!owned && (!look || look.cost > state.coins)) return none(state, { t: "nope" });
  const s = clone(state);
  if (!owned) {
    s.coins -= look!.cost;
    s.looks.push(id);
  }
  s.look = id;
  return none(s, { t: "buy" });
}

export function buy(state: GameState, key: string, rng: Rng = Math.random): Result {
  const item = upgrades(state).find(u => u.key === key);
  if (!item || item.cost > state.coins) return none(state, { t: "nope" });
  const s = clone(state);
  s.coins -= item.cost;
  const [kind, id] = key.split(":");
  if (kind === "gen") s.genLevel[id] = (s.genLevel[id] ?? 1) + 1;
  else if (kind === "storage") s.storageCap += 4;
  else if (kind === "table") {
    s.tables += 1;
    fillOrders(s, rng);
  } else {
    s.extra.push(id);
    if (placeFixture(s, id, 3 * COLS + 3)) return none(s, { t: "buy", stored: id });
  }
  return none(s, { t: "buy" });
}

export interface Advice {
  /** The piece to pick up, and where to drop it. */
  squares: [number, number];
  kind: "insert" | "start" | "merge" | "empty" | "take";
  /** What it leads to. */
  id: string;
}

/** A good next move: finish something ordered, else merge towards it, else tidy up a pair. Never uses up food an order needs as it is. */
export function advise(s: GameState): Advice | null {
  const { keep, chains, make, plan, begun: inUse } = needs(s);
  // What is ready to serve is not an ingredient.
  const spare = stock(s);
  for (const o of s.orders) for (const i of o.items) if (spare[i]) spare[i] -= 1;
  const find = (id: string) => (spare[id] ? s.board.findIndex(p => p?.id === id) : -1);
  let blocked: Advice | null = null;
  // Taking food out needs a free square.
  const room = s.board.some(p => !p);
  // Food first, so that a bowl goes to the dough that is waiting for it before two make a stand.
  for (const id of [...make].sort((a, b) => Number(!!ITEMS[a].tool) - Number(!!ITEMS[b].tool))) {
    const r = plan.get(id) ?? RECIPE_FOR[id];
    if (!r) {
      // Another one is wanted, and one is sitting there with food in it that nobody is waiting for.
      const idle = s.board.findIndex(p => p?.id === id && begun(p) && !inUse.includes(p));
      if (idle >= 0 && room) return { squares: [idle, idle], kind: "take", id };
      // A bowl, from two bottles; or a stand, from two bowls that nothing else needs.
      const under = CHAINS[ITEMS[id].chain!].items[ITEMS[id].tier! - 2];
      const [a, b] = s.board.flatMap((p, i) => (p?.id === under && !begun(p) ? [i] : []));
      if (b !== undefined && !(isVessel(under) && make.has(under))) return { squares: [a, b], kind: "merge", id };
      continue;
    }
    if (r.via === "empty") {
      const from = find(r.inputs[0]);
      if (from >= 0) return { squares: [from, from], kind: "empty", id };
      continue;
    }
    for (let at = 0; at < CELLS; at++) {
      const d = s.board[at];
      if (d?.id !== r.via || d.cook || !(d.hold ?? []).every(h => r.inputs.includes(h))) continue;
      const left = r.inputs.filter(i => !d.hold?.includes(i));
      // All in, and only waiting to hear that nothing more is coming.
      if (!left.length) return { squares: [at, at], kind: "start", id };
      const ready = left.map(find);
      if (ready.every(x => x >= 0)) return { squares: [ready[0], at], kind: "insert", id };
    }
    // Everything is there, but something else is in the way.
    const at = s.board.findIndex(d => d?.id === r.via && !d.cook && !isVessel(d.id) && d.hold?.length && !d.hold.every(h => r.inputs.includes(h)));
    if (at >= 0 && r.inputs.every(i => find(i) >= 0)) blocked ??= { squares: [at, at], kind: "take", id };
  }
  if (blocked && room) return blocked;
  const have = stock(s);
  const pairs: { squares: [number, number]; id: string; useful: boolean }[] = [];
  const first = new Map<string, number>();
  for (let at = 0; at < CELLS; at++) {
    const id = s.board[at]?.id;
    const next = id && nextInChain(id);
    if (!id || !next || begun(s.board[at]) || (isVessel(id) && !make.has(next)) || have[id] - (keep.get(id)?.count ?? 0) < 2) continue;
    const other = first.get(id);
    if (other === undefined) first.set(id, at);
    else pairs.push({ squares: [other, at], id: next, useful: (chains.get(ITEMS[id].chain!) ?? 0) > ITEMS[id].tier! });
  }
  const best = pairs.find(p => p.useful) ?? pairs[0];
  return best ? { squares: best.squares, kind: "merge", id: best.id } : null;
}

export const findHint = (s: GameState): number[] | null => advise(s)?.squares ?? null;

// ---------------------------------------------------------------------------
// The test kitchen: working out a regular's secret dish
// ---------------------------------------------------------------------------

/** What the player has to find for a step: its ingredients, leaving out what the step before made. */
export function stepNeeds(fav: number, step: number): { foods: string[]; via: string } {
  const r = FAVOURITES[fav].steps[step];
  return { foods: r.inputs.filter(i => ITEMS[i].secret === undefined), via: r.via };
}

/** Never part of a secret dish, and there are too many to leave in: what the prep station, the cake stand and the blender turn out. */
const finished = (id: string): boolean => !ITEMS[id].chain && ["d-board", "glass3", "d-blender"].includes(RECIPE_FOR[id]?.via);

/** Everything that could go in: any food the kitchen can make, except parts of secret dishes. */
export function pantryFor(s: GameState): string[] {
  return FOODS.filter(f => !f.secret && !f.puzzle && !f.tool && !finished(f.id) && unlockLevel(f.id) <= s.level).map(f => f.id);
}

/** Foods the player can be sure about: in a try where nothing belonged anywhere. */
export function ruledOut(secret: Secret): Set<string> {
  return new Set(secret.tries.filter(t => !t.right && !t.elsewhere).flatMap(t => t.foods));
}

/** Try some foods cooked one way. Nothing is used up; the regular says how close it was. */
export function experiment(state: GameState, fav: number, foods: string[], via: string, now: number = Date.now()): Result {
  const secret = state.secrets[fav];
  if (!secret || secret.step >= FAVOURITES[fav].steps.length || !foods.length || new Set(foods).size !== foods.length) return none(state, { t: "nope" });
  const s = clone(state);
  const mine = s.secrets[fav];
  const step = mine.step;
  const need = stepNeeds(fav, step);
  const other = FAVOURITES[fav].steps.flatMap((_, i) => (i === step || i < step ? [] : stepNeeds(fav, i).foods));
  const right = foods.filter(f => need.foods.includes(f));
  const missing = need.foods.filter(f => !foods.includes(f));
  const rest = foods.filter(f => !right.includes(f));
  const elsewhere = rest.filter(f => other.includes(f));
  const close = rest.filter(f => !elsewhere.includes(f) && missing.some(m => related(f, m)));
  const viaRight = via === need.via;
  mine.tries.unshift({ step, foods: [...foods], via, right: right.length, elsewhere: elsewhere.length, close: close.length, viaRight });
  const solved = viaRight && !missing.length && !rest.length;
  if (!solved) return none(s, { t: "tried", right: false });
  mine.step += 1;
  mine.hints = [];
  const done = mine.step >= FAVOURITES[fav].steps.length;
  if (done) s.justWon = [FAVOURITES[fav].dish, ...s.justWon];
  const coins = done ? 60 + effort(FAVOURITES[fav].dish) * 4 : 0;
  s.coins += coins;
  const energy = done ? ENERGY_FOR.secretDone : ENERGY_FOR.secretStep;
  addEnergy(s, energy, now);
  return none(s, { t: "solved", fav, step, done, coins, energy });
}

/** Reveal one more thing about the current step. Free; the cooking method comes last. */
export function askHint(state: GameState, fav: number, rng: Rng = Math.random): Result {
  const secret = state.secrets[fav];
  if (!secret || secret.step >= FAVOURITES[fav].steps.length) return none(state);
  const need = stepNeeds(fav, secret.step);
  const left = need.foods.filter(f => !secret.hints.includes(f));
  const next = left.length ? left[Math.floor(rng() * left.length)] : secret.hints.includes(need.via) ? null : need.via;
  if (!next) return none(state);
  const s = clone(state);
  s.secrets[fav].hints.push(next);
  return none(s, { t: "move" });
}

// ---------------------------------------------------------------------------
// Board puzzles: what the main game keeps of them. The puzzles themselves are in puzzles.ts.
// ---------------------------------------------------------------------------

export const puzzleReward = (level: number): number => 30 + level * 8;

/** Remember where a puzzle was left and the steps that can be undone, or forget it to start afresh. */
export function keepPuzzle(state: GameState, level: number, board: (Piece | null)[] | null, past: (Piece | null)[][] = []): Result {
  const s = clone(state);
  const { done } = s.puzzles[level] ?? {};
  s.puzzles[level] = { ...(done ? { done } : {}), ...(board ? { board, past } : {}) };
  return none(s);
}

/** The dish is made: its recipe is yours, with coins and energy the first time. */
export function winPuzzle(state: GameState, level: number, now: number = Date.now()): { state: GameState; coins: number; energy: number } {
  const s = clone(state);
  const coins = s.puzzles[level]?.done ? 0 : puzzleReward(level);
  const energy = coins ? ENERGY_FOR.puzzle : 0;
  if (coins) {
    s.justWon = [PUZZLE_DISHES[level], ...s.justWon];
    addEnergy(s, energy, now);
  }
  s.puzzles[level] = { done: true };
  s.coins += coins;
  return { state: s, coins, energy };
}
