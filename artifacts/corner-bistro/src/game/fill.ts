// Adding the rest of a recipe with one tap, once something is in the equipment.

import { deviceMatches } from "./content.ts";
import { begin } from "./board.ts";
import { needs } from "./needs.ts";
import { canMake, clone, none, stock } from "./state.ts";
import type { GameEvent, GameState, Result } from "./state.ts";

/** One dish that what is in there could become. */
export interface Way {
  out: string;
  /** On hand, and still to be added. */
  add: string[];
  /** Not on hand yet. */
  lack: string[];
  /** A customer's order calls for it, here. */
  asked: boolean;
}
export interface Filling {
  /** What a tap does, or null if that is for the player to say. */
  pick: Way | null;
  /** What to choose between, `pick` included. */
  ways: Way[];
}

const NOTHING: Filling = { pick: null, ways: [] };
const complete = (w: Way) => !w.lack.length;

/** Everything this could become, each dish once. */
function waysFrom(s: GameState, at: number): Way[] {
  const p = s.board[at];
  if (!p?.hold?.length || p.cook) return [];
  const { make, keep, begun } = needs(s);
  const have = stock(s);
  const best = new Map<string, Way>();
  /** What the orders without this dish in them need. */
  const others = (out: string) => needs(s, s.orders.filter(o => !needs(s, [o]).make.has(out))).keep;
  for (const r of deviceMatches(p.id, p.hold, id => canMake(s, id))) {
    const asked = make.has(r.out) && begun.includes(p);
    // Never take what goes straight to a customer, nor, for a dish nobody ordered, what an order needs.
    const free = (id: string) => {
      const k = keep.get(id);
      return (have[id] ?? 0) - (!k ? 0 : asked ? k.count - k.parts : k.count) > 0;
    };
    const rest = r.inputs.filter(i => !p.hold!.includes(i));
    // If it can't be finished yet, it does not hold on to what someone else's dish is waiting for.
    const theirs = asked && !rest.every(free) ? others(r.out) : null;
    const mine = (id: string) => free(id) && (!theirs || have[id] > (theirs.get(id)?.count ?? 0));
    const way = { out: r.out, add: rest.filter(mine), lack: rest.filter(i => !mine(i)), asked };
    const old = best.get(r.out);
    if (!old || way.lack.length < old.lack.length) best.set(r.out, way);
  }
  return [...best.values()];
}

/** How to go on from what is in there: by what customers ordered, or else by what can be finished now. */
export function filling(s: GameState, at: number): Filling {
  const all = waysFrom(s, at);
  if (!all.length) return NOTHING;
  const now = all.find(w => complete(w) && !w.add.length);
  const asked = all.filter(w => w.asked);
  if (asked.length) {
    const done = asked.filter(complete);
    if (done.length > 1) return { pick: null, ways: now && !done.includes(now) ? [...done, now] : done };
    const pick = done[0] ?? asked.reduce((a, b) => (b.lack.length < a.lack.length ? b : a));
    // What is there may be a dish already, though not the one that was ordered.
    const ways = now && now !== pick ? [pick, now] : [pick];
    return pick.add.length || pick === now ? { pick, ways } : now ? { pick: now, ways: [now] } : NOTHING;
  }
  const done = all.filter(complete);
  if (now) return { pick: now, ways: [now, ...done.filter(w => w !== now)] };
  if (done.length) return { pick: done.length === 1 ? done[0] : null, ways: done };
  return all.length === 1 && all[0].add.length ? { pick: all[0], ways: all } : NOTHING;
}

/** Put in whatever is on hand for this dish, from the board first and then from storage, and start if that is everything. */
export function fill(state: GameState, at: number, out: string): Result {
  const way = waysFrom(state, at).find(w => w.out === out);
  if (!way || (!way.add.length && !complete(way))) return none(state);
  const s = clone(state);
  const device = s.board[at]!;
  const events: GameEvent[] = [];
  if (way.add.length) {
    const foods = way.add.map(id => {
      const from = s.board.findIndex(p => p?.id === id && !p.hold?.length);
      if (from >= 0) s.board[from] = null;
      else s.storage.splice(s.storage.findIndex(p => p.id === id), 1);
      return { id, from };
    });
    device.hold = [...device.hold!, ...way.add];
    events.push({ t: "fill", at, foods });
  }
  if (complete(way)) begin(s, at, out, events);
  return { state: s, events };
}
