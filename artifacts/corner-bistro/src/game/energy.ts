import { CHAINS, ITEMS, RECIPE_FOR, isVessel } from "./content.ts";
import { clone, none, guestsFor } from "./state.ts";
import type { GameState, Result } from "./state.ts";

// -- energy: each ingredient from a stall takes one --
/** It comes back by itself up to here. */
export const ENERGY_CAP = 50;
/** Time for one to come back. */
export const ENERGY_MS = 120_000;
/** Below this the counter asks for attention. */
export const ENERGY_LOW = 10;
/** What each way of earning it gives. */
export const ENERGY_FOR = { puzzle: 8, secretStep: 3, secretDone: 5, riddle: 3 };
/** The gift for finishing a level: about a quarter of what a careful cook will use in the next one. The rest is there to be earned. */
export const energyGift = (level: number): number => 2 * guestsFor(level) - 2;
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
/** Add or use energy. Time already waited for the next one still counts. Changes `s` in place. */
export function addEnergy(s: GameState, amount: number, now: number) {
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
export const furthest = (chain: string): number => Math.max(1, CHAINS[chain].items.length - 2);
/** Which steps of a chain a generator of this level can give. */
export const givesSteps = (chain: string, level: number): number[] =>
  [...new Set(GEN_ODDS[level - 1].flatMap((odds, i) => (odds ? [Math.min(i, furthest(chain))] : [])))];
