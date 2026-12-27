import { DEVICES, FAVOURITES, FOODS, GENS, ITEMS, NAMES, effort, newAt, orderedFrom, unlockLevel } from "./content.ts";
import { fits, fitsAll, isDish, writeRiddle } from "./riddles.ts";
import { COLS, CELLS, START_STORAGE, START_TABLES, clone, none, make, canMake, onMenu, place, pick, stock, guestsFor } from "./state.ts";
import type { Order, GameState, GameEvent, Result, Rng } from "./state.ts";
import { ENERGY_CAP, ENERGY_FOR, giftNow, addEnergy, energyFor, MOST_ENERGY, tooBig } from "./energy.ts";
import { orderReady } from "./needs.ts";
import { nextFavourite, visitsToAsk } from "./secrets.ts";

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
/** Most effort an order in this seat may ask for: seat 0 is always quick. */
function seatLimit(seat: number, level: number): [min: number, max: number] {
  if (seat === 0) return [0, Math.min(12, 5 + level)];
  if (seat % 2 === 1) return [3, Math.min(30, 8 + level * 2)];
  return [Math.min(10, 2 + level), Math.min(70, 14 + level * 3)];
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
  if (s.level >= RIDDLE_LEVEL && seat > 0 && !s.orders.some(o => o.riddle) && --s.riddleIn <= 0) {
    const ideas = pool.filter(f => isDish(f.id));
    // Something new waits its turn: it is to be asked for by name.
    const about = !news && isDish(first) ? first : ideas.length ? pick(ideas, weight, rng).id : "latte";
    const riddle = writeRiddle(about, menuFor(s), rng);
    s.riddleIn = riddle ? 4 + Math.floor(rng() * 3) : 1;
    if (riddle) return { uid: s.nextUid++, person, items: [], riddle };
  }
  if (news) s.justWon = s.justWon.filter(id => id !== news);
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
      if (place(s, make(s, f.id), 3 * COLS + 3)) stored.push(f.id);
      unlocked.push(f.id);
    }
    const coins = 20 + s.level * 5;
    s.coins += coins;
    const dishes = newAt(s.level).filter(id => !s.kept?.includes(id));
    // Two of them are asked for by name soon. The rest come up often anyway while they are new.
    const first = dishes.filter(id => !tooBig(s, id)).sort(() => rng() - 0.5).slice(0, 2);
    // Dishes that were won are at the front, and stay.
    s.justWon = [...s.justWon, ...first].slice(0, 12);
    addEnergy(s, energy, now);
    events.push({ t: "level", level: s.level, unlocked, dishes, coins, energy, stored });
  }
  s.visits[order.person] = (s.visits[order.person] ?? 0) + 1;
  // One a level, so that there is time to work it out: whoever has been in most, and never a dish that cannot be made yet.
  const asks = NAMES.map((_, person) => ({ person, fav: nextFavourite(s, person) }))
    .filter(({ person, fav }) => fav >= 0 && (s.visits[person] ?? 0) >= visitsToAsk(fav) && unlockLevel(FAVOURITES[fav].dish) <= s.level)
    .sort((a, b) => s.visits[b.person] - s.visits[a.person])[0]?.fav;
  if (asks !== undefined && s.askedAt !== s.level) {
    s.askedAt = s.level;
    s.secrets[asks] = { step: 0, tries: [], hints: [] };
    events.push({ t: "regular", fav: asks });
  }
  return { state: s, events };
}
