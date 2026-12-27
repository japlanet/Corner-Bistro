import { FAVOURITES, FOODS, ITEMS, NAMES, RECIPE_FOR, effort, related, unlockLevel, usedIn } from "./content.ts";
import { clone, none } from "./state.ts";
import type { GameState, Secret, Result, Rng } from "./state.ts";
import { ENERGY_FOR, addEnergy } from "./energy.ts";

/** The secret dish this person could ask for next, or -1: the second only once the first is solved. */
export function nextFavourite(s: GameState, person: number): number {
  return FAVOURITES.findIndex((f, i) => f.person === person && !s.secrets[i] && !FAVOURITES.slice(0, i).some((g, j) => g.person === person && (s.secrets[j]?.step ?? 0) < g.steps.length));
}
/** Times someone is served before they ask for their secret dish. */
export const VISITS_TO_ASK = 3;
/** The second favourite takes as many visits again. */
export const visitsToAsk = (fav: number): number => (fav < NAMES.length ? 1 : 2) * VISITS_TO_ASK;
/** What the player has to find for a step: its ingredients, leaving out what the step before made. */
export function stepNeeds(fav: number, step: number): { foods: string[]; via: string } {
  const r = FAVOURITES[fav].steps[step];
  return { foods: r.inputs.filter(i => ITEMS[i].secret === undefined), via: r.via };
}

/** Never part of a secret dish, and there are too many to leave in: what the prep station, the cake stand and the blender turn out, and dishes that go into nothing else. */
const finished = (id: string): boolean => !ITEMS[id].chain && (["d-board", "glass3", "d-blender"].includes(RECIPE_FOR[id]?.via) || !usedIn(id, x => !ITEMS[x].secret).length);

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
