import { CHAINS, GENS, ITEMS, RECIPE_FOR, chainFrom, deviceMatches, isVessel, nextInChain, unlockLevel } from "./content.ts";
import type { Recipe } from "./content.ts";
import { COLS, CELLS, clone, none, nearestEmpty, discover, make, canMake, pick, begun } from "./state.ts";
import type { Piece, GameState, GameEvent, Result, Rng } from "./state.ts";
import { energyNow, addEnergy, GEN_ODDS, furthest } from "./energy.ts";
import { needs, shelved } from "./needs.ts";
import { deviceCost } from "./shop.ts";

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
export function begin(s: GameState, at: number, out: string, events: GameEvent[]) {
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
/** Is a bottle of milk wanted for an order as it is, and no empty bottle? */
export function milkWanted(s: GameState): boolean {
  const { keep, make } = needs(s);
  return keep.has(RECIPE_FOR.glass1.inputs[0]) && !make.has("glass1");
}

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
