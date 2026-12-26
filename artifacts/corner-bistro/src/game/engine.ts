// The rules, as pure functions: each takes a state and returns a new one plus
// the events that happened, which the screen turns into sound and movement.
// There is deliberately no clock in here: nothing recharges, spoils or expires.
import { CHAINS, DEVICES, FOODS, GENS, ITEMS, RECIPE_FOR, REGULARS, deviceMatches, effort, handRecipe, nextInChain, related, unlockLevel } from "./content.ts";
import { fits, fitsAll, isDish, writeRiddle } from "./riddles.ts";

export const COLS = 7;
export const ROWS = 9;
export const CELLS = COLS * ROWS;
export const MAX_GEN_LEVEL = 5;
export const START_STORAGE = 8;
export const MAX_STORAGE = 28;
export const START_TABLES = 3;
export const MAX_TABLES = 5;

export interface Piece {
  /** Unique, so the screen can animate a piece as it moves. */
  uid: number;
  id: string;
  /** Board puzzles only: 1 frozen, 2 hidden. */
  ice?: 1 | 2;
  /** Devices: what has been put in so far. */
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
  v: 1;
  board: (Piece | null)[];
  storage: Piece[];
  storageCap: number;
  tables: number;
  coins: number;
  xp: number;
  level: number;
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
  binned: Piece | null;
  /** How often each person has been served. */
  visits: Record<number, number>;
  /** Regulars who have asked for their secret dish. */
  secrets: Record<number, Secret>;
  /** Board puzzles by level: solved ones, and any left half done. */
  puzzles: Record<number, { done?: boolean; board?: (Piece | null)[]; past?: (Piece | null)[][] }>;
  /** Highest level whose puzzle the player has been shown. */
  puzzleSeen: number;
  /** New orders until the next riddle. */
  riddleIn: number;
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
  | { t: "cook"; at: number }
  | { t: "cooked"; uid: number; from: number; to: number; id: string }
  | { t: "new"; id: string }
  | { t: "full" }
  | { t: "nope" }
  | { t: "move" }
  | { t: "bin" }
  | { t: "store" }
  | { t: "serve"; coins: number; xp: number; order: number }
  | { t: "level"; level: number; unlocked: string[]; coins: number }
  | { t: "buy" }
  | { t: "thaw"; at: number }
  | { t: "regular"; person: number }
  | { t: "riddle"; person: number; dish: string; clues: string[]; fits: boolean[]; coins: number; better: string[] }
  | { t: "tried"; right: boolean }
  | { t: "solved"; person: number; step: number; done: boolean; coins: number };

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
  return !secret || (s.secrets[secret.person]?.step ?? 0) > secret.step;
}

function make(s: GameState, id: string): Piece {
  const p: Piece = { uid: s.nextUid++, id };
  if (ITEMS[id].kind === "device") p.hold = [];
  return p;
}

/** Put a new fixture on the board, or in storage (even over its limit) when there is no room. */
function placeFixture(s: GameState, id: string, near: number) {
  const at = nearestEmpty(s.board, near);
  const piece = make(s, id);
  if (at >= 0) s.board[at] = piece;
  else s.storage.push(piece);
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

export function stock(s: GameState): Record<string, number> {
  const have: Record<string, number> = {};
  for (const p of [...s.board, ...s.storage]) if (p) have[p.id] = (have[p.id] ?? 0) + 1;
  return have;
}

export function orderReady(order: Order, have: Record<string, number>): boolean {
  return order.items.length > 0 && order.items.every(i => (have[i] ?? 0) >= order.items.filter(x => x === i).length);
}

/** The ingredient chains that unfinished orders still depend on. */
export function neededChains(s: GameState): Set<string> {
  const have = stock(s);
  const chains = new Set<string>();
  const visit = (id: string) => {
    if (have[id]) return;
    const def = ITEMS[id];
    if (def.chain) chains.add(def.chain);
    else RECIPE_FOR[id].inputs.forEach(visit);
  };
  for (const o of s.orders) o.items.forEach(visit);
  return chains;
}

// ---------------------------------------------------------------------------
// New game and orders
// ---------------------------------------------------------------------------

export function newGame(rng: Rng = Math.random): GameState {
  const s: GameState = {
    v: 1,
    board: Array(CELLS).fill(null),
    storage: [],
    storageCap: START_STORAGE,
    tables: START_TABLES,
    coins: 0,
    xp: 0,
    level: 1,
    orders: [],
    genLevel: {},
    focus: {},
    extra: [],
    seen: [],
    served: 0,
    recent: [],
    binned: null,
    visits: {},
    secrets: {},
    puzzles: {},
    puzzleSeen: 1,
    riddleIn: 1,
    nextUid: 1,
  };
  s.board[2 * COLS + 2] = make(s, "g-coffee");
  s.board[2 * COLS + 4] = make(s, "d-coffee");
  fillOrders(s, rng);
  return s;
}

/** Most effort an order in this seat may ask for: seat 0 is always quick. */
function seatLimit(seat: number, level: number): [min: number, max: number] {
  if (seat === 0) return [0, Math.min(10, 5 + level)];
  if (seat % 2 === 1) return [3, Math.min(24, 8 + level * 2)];
  return [Math.min(8, 2 + level), Math.min(48, 14 + level * 3)];
}

/** Never the same face twice in the room, and people whose secret dish is within reach drop in more. */
function nextPerson(s: GameState, rng: Rng): number {
  const here = new Set(s.orders.map(o => o.person));
  const free = REGULARS.map((_, i) => i).filter(i => !here.has(i));
  return pick(free, i => (s.secrets[i] ? 1 : unlockLevel(REGULARS[i].dish) <= s.level + 1 ? 3 : 0.7), rng);
}

/** Riddles start once there are enough dishes to choose between. */
export const RIDDLE_LEVEL = 4;

/** Every dish the kitchen can turn out now. */
export const menuFor = (s: GameState): string[] => FOODS.filter(f => isDish(f.id) && isKnown(s, f.id) && unlockLevel(f.id) <= s.level).map(f => f.id);

function makeOrder(s: GameState, seat: number, rng: Rng, avoid: string[] = []): Order {
  const [min, max] = seatLimit(seat, s.level);
  const taken = new Set([...s.orders.flatMap(o => o.items), ...avoid]);
  const all = FOODS.filter(f => f.serve && isKnown(s, f.id) && unlockLevel(f.id) <= s.level && effort(f.id) <= max);
  const fresh = all.filter(f => !taken.has(f.id));
  const base = fresh.length ? fresh : all;
  const inRange = base.filter(f => effort(f.id) >= min);
  const pool = inRange.length ? inRange : base;
  const weight = (f: { id: string }) =>
    (s.recent.includes(f.id) ? 0.15 : 1) * (s.level > 1 && unlockLevel(f.id) >= s.level - 1 ? 2.5 : 1) * (s.seen.includes(f.id) ? 1 : 1.6);
  const person = nextPerson(s, rng);
  // Regulars often have the dish you worked out for them.
  const usual = REGULARS[person].dish;
  const first = isKnown(s, usual) && !taken.has(usual) && effort(usual) <= max && rng() < 0.4 ? usual : pick(pool, weight, rng).id;
  // Now and then a craving instead of a name. Never the first table, which always has something simple.
  if (s.level >= RIDDLE_LEVEL && seat > 0 && !s.orders.some(o => o.riddle) && --s.riddleIn <= 0) {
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
    const more = fresh.filter(f => !items.includes(f.id) && effort(f.id) <= left);
    if (!more.length) break;
    items.push(pick(more, weight, rng).id);
  }
  s.recent = [...s.recent, ...items].slice(-10);
  return { uid: s.nextUid++, person, items };
}
export const PEOPLE = 16;

/** Seat new customers at any empty tables. Changes `s` in place. */
export function fillOrders(s: GameState, rng: Rng) {
  while (s.orders.length < s.tables) s.orders.push(makeOrder(s, s.orders.length, rng));
}

export function orderReward(order: Order): { coins: number; xp: number } {
  const total = order.items.reduce((n, i) => n + effort(i), 0);
  const special = order.items.reduce((n, i) => n + (ITEMS[i].secret || ITEMS[i].puzzle ? effort(i) : 0), 0);
  return { coins: 5 + Math.round(total * 1.3 + special * 0.7) + (order.items.length - 1) * 3, xp: 4 + total };
}

/** What a riddle pays for this dish: half for a miss, one and a half times plus a tip when every clue fits. */
export function riddleReward(clues: string[], dish: string): { coins: number; xp: number } {
  const base = orderReward({ uid: 0, person: 0, items: [dish] });
  const share = clues.filter(c => fits(c, dish)).length / clues.length;
  return { coins: share === 1 ? Math.round(base.coins * 1.5) + 12 : Math.round(base.coins * (0.5 + share / 2)), xp: base.xp };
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

export const xpForNext = (level: number) => 22 + 12 * Math.min(level, 25);

/** Send a customer off with a different order. Free, as often as you like. */
export function swapOrder(state: GameState, uid: number, rng: Rng = Math.random): Result {
  const seat = state.orders.findIndex(o => o.uid === uid);
  if (seat < 0) return none(state);
  const s = clone(state);
  const [old] = s.orders.splice(seat, 1);
  s.orders.splice(seat, 0, makeOrder(s, seat, rng, old.items));
  return none(s, { t: "move" });
}

export function serve(state: GameState, uid: number, rng: Rng = Math.random): Result {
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
  s.xp += reward.xp;
  s.served += 1;
  events.push({ t: "serve", ...reward, order: uid });
  if (order.riddle) {
    const clues = order.riddle;
    const dish = order.items[0];
    const better = fitsAll(clues, dish) ? [] : menuFor(s).filter(d => fitsAll(clues, d)).sort((a, b) => effort(a) - effort(b)).slice(0, 3);
    events.push({ t: "riddle", person: order.person, dish, clues, fits: clues.map(c => fits(c, dish)), coins: reward.coins, better });
  }
  while (s.xp >= xpForNext(s.level)) {
    s.xp -= xpForNext(s.level);
    s.level += 1;
    const unlocked: string[] = [];
    for (const f of [...GENS, ...DEVICES]) {
      if (f.level !== s.level) continue;
      placeFixture(s, f.id, 3 * COLS + 3);
      unlocked.push(f.id);
    }
    const coins = 20 + s.level * 5;
    s.coins += coins;
    events.push({ t: "level", level: s.level, unlocked, coins });
  }
  s.visits[order.person] = (s.visits[order.person] ?? 0) + 1;
  // One newcomer at a time, whoever has been in most; never a dish that cannot be made yet.
  const asks = REGULARS.map((_, i) => i)
    .filter(i => !s.secrets[i] && (s.visits[i] ?? 0) >= VISITS_TO_ASK && unlockLevel(REGULARS[i].dish) <= s.level)
    .sort((a, b) => s.visits[b] - s.visits[a])[0];
  if (asks !== undefined) {
    s.secrets[asks] = { step: 0, tries: [], hints: [] };
    events.push({ t: "regular", person: asks });
  }
  s.orders.splice(seat, 1);
  s.orders.splice(seat, 0, makeOrder(s, seat, rng, order.items));
  return { state: s, events };
}

// ---------------------------------------------------------------------------
// Board actions
// ---------------------------------------------------------------------------

/** Chance of each step (1, 2, 3, ...) by generator level. */
export const GEN_ODDS: number[][] = [
  [1],
  [0.6, 0.4],
  [0.35, 0.4, 0.25],
  [0.2, 0.35, 0.45],
  [0.1, 0.25, 0.4, 0.25],
];

export function tapGenerator(state: GameState, at: number, rng: Rng = Math.random): Result {
  const gen = GENS.find(g => g.id === state.board[at]?.id);
  if (!gen) return none(state);
  const to = nearestEmpty(state.board, at);
  if (to < 0) return none(state, { t: "full" });
  const s = clone(state);
  let chains = gen.chains;
  if (s.focus[gen.id]) chains = [s.focus[gen.id]];
  else {
    // Lean towards what the waiting customers need, so tapping is rarely wasted.
    const needed = neededChains(s);
    const useful = chains.filter(c => needed.has(c));
    if (useful.length && rng() < 0.8) chains = useful;
  }
  const items = CHAINS[chains[Math.floor(rng() * chains.length)]].items;
  const odds = GEN_ODDS[(s.genLevel[gen.id] ?? 1) - 1];
  const tier = Math.min(pick(odds.map((_, i) => i), i => odds[i], rng), items.length - 2);
  const piece = make(s, items[tier]);
  s.board[to] = piece;
  const events: GameEvent[] = [{ t: "spawn", uid: piece.uid, from: at, to }];
  discover(s, piece.id, events);
  return { state: s, events };
}

export type DropKind = "move" | "swap" | "merge" | "combine" | "insert" | "none";

/** What dropping the piece at `from` onto `to` would do. Also used to light up targets while dragging. */
export function dropKind(s: GameState, from: number, to: number): DropKind {
  const a = s.board[from];
  const b = s.board[to];
  if (!a || from === to) return "none";
  if (!b) return "move";
  if (a.id === b.id && nextInChain(a.id)) return "merge";
  if (ITEMS[a.id].kind === "food") {
    if (ITEMS[b.id].kind === "device") {
      const contents = b.cook ? [] : b.hold ?? [];
      if (deviceMatches(b.id, [...contents, a.id], id => isKnown(s, id)).length) return "insert";
    } else if (handRecipe(a.id, b.id, id => isKnown(s, id))) return "combine";
  }
  return "swap";
}

export function drop(state: GameState, from: number, to: number): Result {
  const kind = dropKind(state, from, to);
  if (kind === "none") return none(state);
  let s = clone(state);
  const events: GameEvent[] = [];
  const a = s.board[from]!;
  const b = s.board[to];
  if (kind === "move" || kind === "swap") {
    s.board[to] = a;
    s.board[from] = b;
    events.push({ t: "move" });
  } else if (kind === "merge" || kind === "combine") {
    const id = kind === "merge" ? nextInChain(a.id)! : handRecipe(a.id, b!.id, x => isKnown(s, x))!.out;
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
    const device = s.board[to]!;
    device.hold = [...(device.hold ?? []), a.id];
    events.push({ t: "insert", at: to, id: a.id });
    const match = deviceMatches(device.id, device.hold, id => isKnown(s, id)).find(r => r.inputs.length === device.hold!.length);
    if (match) {
      device.hold = [];
      device.cook = match.out;
      device.batch = s.nextUid++;
      events.push({ t: "cook", at: to });
    }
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

/** Take everything back out of a device, as far as there is room. */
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

/** Cut a merged ingredient back into two of the step below. */
export function split(state: GameState, at: number): Result {
  const def = ITEMS[state.board[at]?.id ?? ""];
  if (!def?.chain || def.tier! < 2) return none(state);
  const to = nearestEmpty(state.board, at);
  if (to < 0) return none(state, { t: "full" });
  const s = clone(state);
  const lower = CHAINS[def.chain].items[def.tier! - 2];
  const events: GameEvent[] = [];
  s.board[at] = make(s, lower);
  const second = make(s, lower);
  s.board[to] = second;
  events.push({ t: "spawn", uid: second.uid, from: at, to });
  discover(s, lower, events);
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

/** Throw food away. Generators and devices cannot be binned. */
export function bin(state: GameState, at: number): Result {
  const p = state.board[at];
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

const GEN_COST = [50, 120, 260, 500];

export function upgrades(s: GameState): Upgrade[] {
  const list: Upgrade[] = [];
  for (const g of GENS) {
    const lv = s.genLevel[g.id] ?? 1;
    if (g.level > s.level || lv >= MAX_GEN_LEVEL) continue;
    list.push({ key: `gen:${g.id}`, icon: g.id, name: `${g.name}, level ${lv + 1}`, detail: "More advanced ingredients", cost: GEN_COST[lv - 1] });
  }
  if (s.storageCap < MAX_STORAGE)
    list.push({ key: "storage", icon: "storage", name: "Four more shelves", detail: `Storage grows to ${s.storageCap + 4}`, cost: 40 + (s.storageCap - START_STORAGE) * 15 });
  if (s.tables < MAX_TABLES)
    list.push({ key: "table", icon: "table", name: "Another table", detail: `${s.tables + 1} customers at a time`, cost: s.tables === 3 ? 150 : 400 });
  for (const d of DEVICES)
    if (d.level <= s.level && !s.extra.includes(d.id)) list.push({ key: `dev:${d.id}`, icon: d.id, name: `Second ${d.name.toLowerCase()}`, detail: "Cook two things at once", cost: 120 + d.level * 10 });
  return list;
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
    placeFixture(s, id, 3 * COLS + 3);
  }
  return none(s, { t: "buy" });
}

/** Two pieces that would merge, or an item that belongs in a waiting dish: a nudge when the player pauses. */
export function findHint(s: GameState): number[] | null {
  const at = new Map<string, number>();
  for (let i = 0; i < CELLS; i++) {
    const p = s.board[i];
    if (!p || !nextInChain(p.id)) continue;
    const other = at.get(p.id);
    if (other !== undefined) return [other, i];
    at.set(p.id, i);
  }
  return null;
}

// ---------------------------------------------------------------------------
// The test kitchen: working out a regular's secret dish
// ---------------------------------------------------------------------------

/** What the player has to find for a step: its ingredients, leaving out what the step before made. */
export function stepNeeds(person: number, step: number): { foods: string[]; via: string } {
  const r = REGULARS[person].steps[step];
  return { foods: r.inputs.filter(i => ITEMS[i].secret === undefined), via: r.via };
}

/** Everything that could go in: any food the kitchen can make, except parts of secret dishes. */
export function pantryFor(s: GameState): string[] {
  return FOODS.filter(f => !f.secret && !f.puzzle && unlockLevel(f.id) <= s.level).map(f => f.id);
}

/** Foods the player can be sure about: in a try where nothing belonged anywhere. */
export function ruledOut(secret: Secret): Set<string> {
  return new Set(secret.tries.filter(t => !t.right && !t.elsewhere).flatMap(t => t.foods));
}

/** Try some foods cooked one way. Nothing is used up; the regular says how close it was. */
export function experiment(state: GameState, person: number, foods: string[], via: string): Result {
  const secret = state.secrets[person];
  if (!secret || secret.step >= REGULARS[person].steps.length || !foods.length || new Set(foods).size !== foods.length) return none(state, { t: "nope" });
  const s = clone(state);
  const mine = s.secrets[person];
  const step = mine.step;
  const need = stepNeeds(person, step);
  const other = REGULARS[person].steps.flatMap((_, i) => (i === step || i < step ? [] : stepNeeds(person, i).foods));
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
  const done = mine.step >= REGULARS[person].steps.length;
  const coins = done ? 60 + effort(REGULARS[person].dish) * 4 : 0;
  s.coins += coins;
  return none(s, { t: "solved", person, step, done, coins });
}

/** Reveal one more thing about the current step. Free; the cooking method comes last. */
export function askHint(state: GameState, person: number, rng: Rng = Math.random): Result {
  const secret = state.secrets[person];
  if (!secret || secret.step >= REGULARS[person].steps.length) return none(state);
  const need = stepNeeds(person, secret.step);
  const left = need.foods.filter(f => !secret.hints.includes(f));
  const next = left.length ? left[Math.floor(rng() * left.length)] : secret.hints.includes(need.via) ? null : need.via;
  if (!next) return none(state);
  const s = clone(state);
  s.secrets[person].hints.push(next);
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

/** The dish is made: its recipe is yours, with coins the first time. */
export function winPuzzle(state: GameState, level: number): { state: GameState; coins: number } {
  const s = clone(state);
  const coins = s.puzzles[level]?.done ? 0 : puzzleReward(level);
  s.puzzles[level] = { done: true };
  s.coins += coins;
  return { state: s, coins };
}
