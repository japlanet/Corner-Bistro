// Three quick games that earn energy. Each deals a fresh round every time, so there is always one to play.
// No timers: they reward thinking, not speed.
import { FOODS, ITEMS, RECIPES, RECIPE_FOR, unlockLevel } from "./content.ts";
import { isKnown, menuFor } from "./engine.ts";
import type { GameState, Rng } from "./engine.ts";

export type GameId = "shelves" | "pairs" | "quiz";
/** The most energy a round gives, and the least for finishing one. */
export const GAMES: { id: GameId; name: string; detail: string; icon: string; from: number; most: number; least: number }[] = [
  { id: "shelves", name: "Tidy the shelves", detail: "Sort the jars so each holds one kind", icon: "storage", from: 1, most: 16, least: 16 },
  { id: "pairs", name: "Pantry pairs", detail: "Find the matching cards", icon: "fruit1", from: 1, most: 14, least: 7 },
  { id: "quiz", name: "What goes in it?", detail: "Pick the ingredients of five dishes", icon: "book", from: 3, most: 15, least: 4 },
];

export function shuffle<T>(list: T[], rng: Rng): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Ingredients the player has come across, no two from one merge line until every line has had a turn: neighbours look alike. */
function ingredients(level: number, n: number, rng: Rng): string[] {
  const pool = shuffle(FOODS.filter(f => f.chain && !f.tool && unlockLevel(f.id) <= level).map(f => f.id), rng);
  const lines = new Map<string, string[]>();
  for (const id of pool) lines.set(ITEMS[id].chain!, [...(lines.get(ITEMS[id].chain!) ?? []), id]);
  const out: string[] = [];
  for (let turn = 0; out.length < n && turn < 9; turn++) for (const ids of lines.values()) if (ids[turn] && out.length < n) out.push(ids[turn]);
  return out;
}

// -- tidy the shelves: pour-and-sort. A jar holds four, and only the top moves. --

export const JAR = 4;
/** Each jar from the bottom up. */
export type Jars = string[][];

/** How many pieces would move from one jar to another: the run of one kind on top, as far as there is room. */
export function canMove(jars: Jars, from: number, to: number): number {
  const a = jars[from], b = jars[to];
  if (from === to || !a.length || b.length >= JAR || (b.length && b[b.length - 1] !== a[a.length - 1])) return 0;
  let run = 1;
  while (run < a.length && a[a.length - 1 - run] === a[a.length - 1]) run++;
  return Math.min(run, JAR - b.length);
}
export function moveJar(jars: Jars, from: number, to: number): Jars {
  const n = canMove(jars, from, to);
  if (!n) return jars;
  return jars.map((x, i) => (i === from ? x.slice(0, -n) : i === to ? [...x, ...jars[from].slice(-n)] : x));
}
const full = (j: string[]) => j.length === JAR && j.every(x => x === j[0]);
export const tidy = (jars: Jars): boolean => jars.every(j => !j.length || full(j));
/** Moves worth making: not emptying a jar of one kind into an empty one, which changes nothing. */
const moves = (jars: Jars): [number, number][] =>
  jars.flatMap((a, i) => (full(a) ? [] : jars.flatMap((b, j): [number, number][] => (canMove(jars, i, j) && (b.length || a.some(x => x !== a[0])) ? [[i, j]] : []))));
export const jarsStuck = (jars: Jars): boolean => !tidy(jars) && !moves(jars).length;

/** A way to finish from here, or null if there is none (or none was found within the limit). */
export function sortJars(start: Jars, limit = 20000): [number, number][] | null {
  const seen = new Set<string>();
  const path: [number, number][] = [];
  const go = (jars: Jars): boolean => {
    if (tidy(jars)) return true;
    const key = jars.map(j => j.join()).sort().join("|");
    if (seen.has(key) || seen.size > limit) return false;
    seen.add(key);
    // Onto its own kind first, and into an empty jar last.
    for (const [i, j] of moves(jars).sort((x, y) => Number(!jars[x[1]].length) - Number(!jars[y[1]].length))) {
      path.push([i, j]);
      if (go(moveJar(jars, i, j))) return true;
      path.pop();
    }
    return false;
  };
  return go(start) ? path : null;
}

/**
 * The next step for a hint, and the way it belongs to. Following hints keeps to one way: looking for a new one each time can
 * go back and forth for ever.
 */
export const hintFor = (jars: Jars, way: [number, number][] | null): [number, number][] | null => (way?.length ? way : sortJars(jars));
/** What is left of that way after a move, or null if the player went another way. */
export const stillOn = (way: [number, number][] | null, from: number, to: number): [number, number][] | null => (way?.length && way[0][0] === from && way[0][1] === to ? way.slice(1) : null);

/** Mixed-up jars and two empty ones, always possible to sort. */
export function dealJars(level: number, rng: Rng): Jars {
  const kinds = ingredients(level, level < 5 ? 4 : level < 15 ? 5 : 6, rng);
  for (;;) {
    const mixed = shuffle(kinds.flatMap(k => Array<string>(JAR).fill(k)), rng);
    const jars: Jars = [...kinds.map((_, i) => mixed.slice(i * JAR, (i + 1) * JAR)), [], []];
    if (!jars.some(full) && sortJars(jars)) return jars;
  }
}

// -- pantry pairs --

export const PAIRS = 8;
export function dealPairs(level: number, rng: Rng): string[] {
  const ids = ingredients(level, PAIRS, rng);
  return shuffle([...ids, ...ids], rng);
}
const [, PAIRS_GAME, QUIZ_GAME] = GAMES;
/** Everyone needs a few misses to find out what is where. */
export const pairsEnergy = (misses: number): number => Math.max(PAIRS_GAME.least, PAIRS_GAME.most - Math.max(0, misses - 7));

// -- what goes in it? --

export interface Question {
  dish: string;
  /** What to choose between. */
  options: string[];
  answer: string[];
}
export const QUESTIONS = 5;

/** Dishes from the menu, each with its ingredients among others that are used in dishes like it. */
export function dealQuiz(s: GameState, rng: Rng): Question[] {
  const parts = (id: string) => RECIPE_FOR[id].inputs;
  // Coffees say what is in them, and can be made in more than one order.
  const menu = menuFor(s).filter(id => !ITEMS[id].chain && ITEMS[id].shelf !== "coffee" && parts(id).length > 1);
  const usable = (id: string) => isKnown(s, id) && unlockLevel(id) <= s.level && !ITEMS[id].tool;
  const everything = [...new Set(menu.flatMap(parts))].filter(usable);
  return shuffle(menu, rng).slice(0, QUESTIONS).map(dish => {
    const answer = parts(dish);
    // Anything that goes into it some other way would be a fair answer too, so it is left out.
    const fair = new Set(RECIPES.filter(r => r.out === dish).flatMap(r => r.inputs));
    const like = shuffle([...new Set(menu.filter(d => d !== dish && ITEMS[d].shelf === ITEMS[dish].shelf).flatMap(parts))].filter(usable), rng);
    // Nor a step before or after the right one: bottle or jug of milk would be a guess.
    const lines = new Set(answer.map(i => ITEMS[i].chain).filter(Boolean));
    const others = [...new Set([...like, ...shuffle(everything, rng)])].filter(i => !fair.has(i) && i !== dish && !lines.has(ITEMS[i].chain));
    return { dish, answer, options: shuffle([...answer, ...others].slice(0, answer.length > 2 ? 8 : 6), rng) };
  });
}
/** An equal share for each perfect answer, less for part of one. */
export const quizEnergy = (hits: number[]): number => Math.max(QUIZ_GAME.least, Math.round(hits.reduce((n, h) => n + h, 0) * QUIZ_GAME.most / QUESTIONS));
