import { CHAINS, ITEMS, RECIPE_FOR, recipeWith, deviceMatches, isVessel, nextInChain } from "./content.ts";
import type { Recipe } from "./content.ts";
import { CELLS, canMake, begun, stock } from "./state.ts";
import type { Piece, Order, GameState } from "./state.ts";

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
  /** For each chain, all that is wanted of it, counted in first steps: each step is two of the one before. */
  wants: Record<string, number>;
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
  const out: Needs = { keep: new Map(), chains: new Map(), short: new Set(), wants: {}, make: new Set(), plan: new Map(), begun: [] };
  const { wants } = out;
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
/** What an order needs that is in storage and missing on the board, each piece listed: stalls and devices first, then ingredients. Finished dishes are served from there. */
export function shelved(s: GameState, orders: Order[] = s.orders): string[] {
  const { keep, chains, short, wants, plan } = needs(s, orders);
  const count = (list: (Piece | null)[], id: string) => list.filter(p => p?.id === id && !begun(p)).length;
  // What only needs merging, once it is all on the board. If a stall has to be tapped anyway, that comes first.
  const steps = [...chains].filter(([chain]) => !short.has(chain)).flatMap(([chain, tier]) => {
    const lower = CHAINS[chain].items.slice(0, tier);
    const spare = (id: string) => count(s.board, id) - (keep.get(id)?.count ?? 0);
    let left = wants[chain] - lower.reduce((n, id, t) => n + Math.max(0, spare(id)) * 2 ** t, 0);
    return lower.map((id, t) => ({ id, worth: 2 ** t })).reverse().flatMap(({ id, worth }) => {
      const list: string[] = [];
      for (let n = count(s.storage, id) + Math.min(0, spare(id)); n > 0 && left > 0; n--, left -= worth) list.push(id);
      return list;
    });
  });
  const fixtures = new Set([...[...chains.keys()].map(c => CHAINS[c].gen!), ...[...plan.values()].map(r => r.via)]);
  return [
    ...[...fixtures].filter(id => !s.board.some(p => p?.id === id) && ITEMS[id] && ITEMS[id].kind !== "food" && count(s.storage, id)),
    ...[...keep].flatMap(([id, k]) => Array<string>(Math.min(count(s.storage, id), Math.max(0, k.parts - count(s.board, id)))).fill(id)),
    ...steps,
  ];
}
export interface Advice {
  /** The piece to pick up, and where to drop it. */
  squares: [number, number];
  kind: "insert" | "start" | "merge" | "empty" | "take" | "tap";
  /** What it leads to. */
  id: string;
}

/** A good next move: finish something ordered, else merge towards it, else fetch what is missing, else tidy up a pair. Never uses up food an order needs as it is. */
export function advise(s: GameState): Advice | null {
  const { keep, chains, short, make, plan, begun: inUse } = needs(s);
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
  const useful = pairs.find(p => p.useful);
  if (!useful && room) {
    const at = s.board.findIndex(p => p && [...short].some(chain => CHAINS[chain].gen === p.id));
    if (at >= 0) return { squares: [at, at], kind: "tap", id: s.board[at]!.id };
  }
  const best = useful ?? pairs[0];
  return best ? { squares: best.squares, kind: "merge", id: best.id } : null;
}

export const findHint = (s: GameState): number[] | null => advise(s)?.squares ?? null;
