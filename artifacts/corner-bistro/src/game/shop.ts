import { DEVICES, GENS } from "./content.ts";
import { COLS, MAX_GEN_LEVEL, START_STORAGE, MAX_STORAGE, MAX_TABLES, clone, none, make, place } from "./state.ts";
import type { GameState, Result, Rng } from "./state.ts";
import { fillOrders } from "./orders.ts";

export const deviceCost = (id: string): number => 120 + DEVICES.find(d => d.id === id)!.level * 10;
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
    if (place(s, make(s, id), 3 * COLS + 3)) return none(s, { t: "buy", stored: id });
  }
  return none(s, { t: "buy" });
}
