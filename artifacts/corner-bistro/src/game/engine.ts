// The rules, as pure functions: each takes a state and returns a new one plus
// the events that happened, which the screen turns into sound and movement.
// There is deliberately no clock in here: nothing recharges, spoils or expires.
import { CHAINS, DEVICES, FOODS, GENS, ITEMS, RECIPE_FOR, deviceMatches, effort, handRecipe, nextInChain, unlockLevel } from "./content.ts";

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
  items: string[];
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
  nextUid: number;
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
  | { t: "buy" };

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
  return order.items.every(i => (have[i] ?? 0) >= order.items.filter(x => x === i).length);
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

function makeOrder(s: GameState, seat: number, rng: Rng, avoid: string[] = []): Order {
  const [min, max] = seatLimit(seat, s.level);
  const taken = new Set([...s.orders.flatMap(o => o.items), ...avoid]);
  const all = FOODS.filter(f => f.serve && unlockLevel(f.id) <= s.level && effort(f.id) <= max);
  const fresh = all.filter(f => !taken.has(f.id));
  const base = fresh.length ? fresh : all;
  const inRange = base.filter(f => effort(f.id) >= min);
  const pool = inRange.length ? inRange : base;
  const weight = (f: { id: string }) =>
    (s.recent.includes(f.id) ? 0.15 : 1) * (s.level > 1 && unlockLevel(f.id) >= s.level - 1 ? 2.5 : 1) * (s.seen.includes(f.id) ? 1 : 1.6);
  const first = pick(pool, weight, rng).id;
  const items = [first];
  const most = seat === 0 || s.level < 3 ? 1 : seat % 2 === 1 || s.level < 8 ? 2 : 3;
  while (items.length < most && rng() < 0.6) {
    const left = max - items.reduce((n, i) => n + effort(i), 0);
    const more = fresh.filter(f => !items.includes(f.id) && effort(f.id) <= left);
    if (!more.length) break;
    items.push(pick(more, weight, rng).id);
  }
  s.recent = [...s.recent, ...items].slice(-10);
  // Never the same face twice in the room.
  const faces = new Set(s.orders.map(o => o.person));
  let person = Math.floor(rng() * PEOPLE);
  while (faces.has(person)) person = (person + 1) % PEOPLE;
  return { uid: s.nextUid++, person, items };
}
export const PEOPLE = 16;

/** Seat new customers at any empty tables. Changes `s` in place. */
export function fillOrders(s: GameState, rng: Rng) {
  while (s.orders.length < s.tables) s.orders.push(makeOrder(s, s.orders.length, rng));
}

export function orderReward(order: Order): { coins: number; xp: number } {
  const total = order.items.reduce((n, i) => n + effort(i), 0);
  return { coins: 5 + Math.round(total * 1.3) + (order.items.length - 1) * 3, xp: 4 + total };
}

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
  const reward = orderReward(order);
  s.coins += reward.coins;
  s.xp += reward.xp;
  s.served += 1;
  events.push({ t: "serve", ...reward, order: uid });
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
      if (deviceMatches(b.id, [...contents, a.id]).length) return "insert";
    } else if (handRecipe(a.id, b.id)) return "combine";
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
    const id = kind === "merge" ? nextInChain(a.id)! : handRecipe(a.id, b!.id)!.out;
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
    const match = deviceMatches(device.id, device.hold).find(r => r.inputs.length === device.hold!.length);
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
