// Board puzzles: a small fixed set of pieces, one dish to make from them, no generators.
//
// Frozen pieces can be seen but not moved. Dropping a match (or the other half of a
// by-hand recipe) onto one thaws it. Hidden squares show what they hold, still frozen,
// once a piece next to them has thawed. The boards themselves are in puzzle-data.ts,
// made and checked by tools/make-puzzles.mjs.

import type { Recipe } from "./content.ts";
import { ITEMS, PUZZLE_DISHES, RECIPES, RECIPE_FOR, deviceMatches, handRecipe, isVessel, nextInChain, partsFor, unlockLevel } from "./content.ts";
import type { DropKind, GameEvent, Piece } from "./engine.ts";
import { PUZZLE_DATA } from "./puzzle-data.ts";

export interface Puzzle {
  level: number;
  dish: string;
  cols: number;
  /** One word per square: "." empty, "milk1" loose, "*milk1" frozen, "?milk1" hidden. */
  cells: string[];
}
export type PuzzleBoard = (Piece | null)[];

/** In level order; the first belongs to level 2. */
export const PUZZLES: Puzzle[] = PUZZLE_DATA.map(([level, cols, cells]) => ({ level, dish: PUZZLE_DISHES[level], cols, cells: cells.split(" ") }));

/** What can be cooked here: everything ordinary up to this level, and the new dish. */
const knowsFor = (p: { level: number; dish: string }) => (id: string) => id === p.dish || (!ITEMS[id].secret && !ITEMS[id].puzzle && unlockLevel(id) <= p.level);

export function layOut(p: Puzzle): PuzzleBoard {
  return p.cells.map((word, i) => {
    if (word === ".") return null;
    const ice = word[0] === "*" ? 1 : word[0] === "?" ? 2 : 0;
    const id = ice ? word.slice(1) : word;
    return { uid: i + 1, id, ...(ice ? { ice } : {}), ...(ITEMS[id].kind === "device" ? { hold: [] } : {}) } as Piece;
  });
}

/** Bottles and bowls only merge as far as the dish calls for, so that nobody loses a bowl to a cake stand. */
function merges(p: Puzzle, id: string): string | null {
  const next = nextInChain(id);
  return next && (!ITEMS[next].tool || [...partsOf(p.dish)].some(x => ITEMS[x].tool && ITEMS[x].tier! >= ITEMS[next].tier!)) ? next : null;
}

/** What thaws a frozen piece here: its match, something it combines with, or nothing. */
export function thawedBy(p: Puzzle, id: string): "match" | "combine" | null {
  if (merges(p, id)) return "match";
  return RECIPES.some(r => r.via === "hand" && r.inputs.includes(id) && knowsFor(p)(r.out)) ? "combine" : null;
}

export function puzzleDropKind(p: Puzzle, board: PuzzleBoard, from: number, to: number): Exclude<DropKind, "refuse"> {
  const a = board[from];
  const b = board[to];
  if (!a || a.ice || from === to) return "none";
  if (!b) return "move";
  if (b.ice === 2) return "none";
  const knows = knowsFor(p);
  if (a.id === b.id && merges(p, a.id) && !a.hold?.length && !b.hold?.length) return "merge";
  if (ITEMS[a.id].kind === "food") {
    if (isVessel(a.id) && !b.ice && ITEMS[b.id].kind === "food" && deviceMatches(a.id, [...(a.hold ?? []), b.id], knows).length) return "insert";
    if (ITEMS[b.id].kind === "device" || (isVessel(b.id) && !b.ice)) {
      if (deviceMatches(b.id, [...(b.hold ?? []), a.id], knows).length) return "insert";
    } else if (handRecipe(a.id, b.id, knows)) return "combine";
  }
  return b.ice ? "none" : "swap";
}

const besides = (at: number, cols: number, cells: number): number[] =>
  [at % cols ? at - 1 : -1, at % cols < cols - 1 ? at + 1 : -1, at - cols, at + cols].filter(i => i >= 0 && i < cells);

function nearestFree(board: PuzzleBoard, from: number, cols: number): number {
  let best = -1, far = Infinity;
  board.forEach((x, i) => {
    const d = (Math.floor(i / cols) - Math.floor(from / cols)) ** 2 + ((i % cols) - (from % cols)) ** 2;
    if (!x && d < far) [best, far] = [i, d];
  });
  return best;
}

export interface PuzzleResult { board: PuzzleBoard; events: GameEvent[]; solved: boolean }

export function puzzleDrop(p: Puzzle, before: PuzzleBoard, from: number, to: number): PuzzleResult {
  const kind = puzzleDropKind(p, before, from, to);
  if (kind === "none") return { board: before, events: [{ t: "nope" }], solved: false };
  const board = structuredClone(before);
  const events: GameEvent[] = [];
  const knows = knowsFor(p);
  const fresh = () => Math.max(0, ...board.map(x => x?.uid ?? 0), ...before.map(x => x?.uid ?? 0)) + 1;
  const a = board[from]!;
  const b = board[to];
  let made = "";
  if (kind === "move" || kind === "swap") {
    board[to] = a;
    board[from] = b;
    events.push({ t: "move" });
  } else if (kind === "insert") {
    board[from] = null;
    // A bowl can also be brought to the food.
    const scoop = isVessel(a.id);
    const food = scoop ? b!.id : a.id;
    const device = scoop ? (board[to] = a) : b!;
    device.hold = [...(device.hold ?? []), food];
    events.push({ t: "insert", at: to, id: food });
    const match = deviceMatches(device.id, device.hold, knows).find(r => r.inputs.length === device.hold!.length);
    if (match && isVessel(device.id)) {
      made = match.out;
      const uid = fresh();
      board[to] = { uid, id: made };
      events.push({ t: "combine", uid, at: to, id: made });
    } else if (match) {
      device.hold = [];
      made = match.out;
      // The square the last ingredient came from is always free.
      const at = nearestFree(board, to, p.cols);
      const uid = fresh();
      board[at] = { uid, id: made };
      events.push({ t: "cooked", uid, from: to, to: at, id: made });
    }
  } else {
    made = kind === "merge" ? nextInChain(a.id)! : handRecipe(a.id, b!.id, knows)!.out;
    const uid = fresh();
    board[from] = null;
    board[to] = { uid, id: made };
    events.push({ t: kind, uid, at: to, id: made });
    if (b!.ice) {
      events.push({ t: "thaw", at: to });
      for (const n of besides(to, p.cols, board.length)) if (board[n]?.ice === 2) board[n]!.ice = 1;
    }
  }
  return { board, events, solved: made === p.dish };
}

/** Take a device's contents back out. */
export function puzzleEmpty(p: Puzzle, before: PuzzleBoard, at: number): PuzzleResult {
  const board = structuredClone(before);
  const events: GameEvent[] = [];
  let uid = Math.max(...board.map(x => x?.uid ?? 0));
  for (const id of board[at]?.hold?.splice(0) ?? []) {
    const to = nearestFree(board, at, p.cols);
    board[to] = { uid: ++uid, id };
    events.push({ t: "spawn", uid, from: at, to });
  }
  return { board, events, solved: false };
}

// ---------------------------------------------------------------------------
// Solving
// ---------------------------------------------------------------------------

/** One useful move: these foods come together, the last of them on square `at` if it is frozen. */
export interface Step { foods: string[]; via: string; out: string; at?: number }
interface Pos { loose: string[]; ice: Map<number, { id: string; hidden: boolean }> }

const readPos = (board: PuzzleBoard): Pos => {
  const pos: Pos = { loose: [], ice: new Map() };
  board.forEach((x, i) => {
    if (!x) return;
    if (x.ice) pos.ice.set(i, { id: x.id, hidden: x.ice === 2 });
    else if (ITEMS[x.id].kind === "food") pos.loose.push(x.id, ...(x.hold ?? []));
    else pos.loose.push(...(x.hold ?? []));
  });
  return pos;
};

/** Everything that goes into a dish at any stage. Moves that make anything else cannot help. */
function partsOf(id: string, out = new Set<string>()): Set<string> {
  if (out.has(id)) return out;
  out.add(id);
  if (RECIPE_FOR[id]) partsFor(RECIPE_FOR[id]).forEach(i => partsOf(i, out));
  return out;
}

/** The recipes that matter to a puzzle: those leading to its dish, and by-hand ones by what they take. Worked out once, since a hint looks at thousands of positions. */
interface Useful { parts: Recipe[]; byHand: Map<string, [Recipe, string][]> }
const useful = new Map<string, Useful>();
function usefulFor(p: Puzzle): Useful {
  const old = useful.get(p.dish);
  if (old) return old;
  const knows = knowsFor(p), parts = partsOf(p.dish);
  const out: Useful = { parts: RECIPES.filter(r => knows(r.out) && parts.has(r.out)), byHand: new Map() };
  for (const r of RECIPES) if (r.via === "hand" && knows(r.out))
    for (const [a, b] of new Map([r.inputs, [...r.inputs].reverse()] as [string, string][])) out.byHand.set(b, [...(out.byHand.get(b) ?? []), [r, a]]);
  useful.set(p.dish, out);
  return out;
}

/** Moves worth considering: merges, and recipes that lead towards the dish or thaw something. */
export function stepsFrom(p: Puzzle, pos: Pos, devices: Set<string>): Step[] {
  const out: Step[] = [];
  const count = new Map<string, number>();
  for (const id of pos.loose) count.set(id, (count.get(id) ?? 0) + 1);
  const { parts, byHand } = usefulFor(p);
  const shown = [...pos.ice].filter(([, x]) => !x.hidden);
  for (const [id, n] of count) {
    const next = merges(p, id);
    if (!next) continue;
    if (n > 1) out.push({ foods: [id, id], via: "hand", out: next });
    for (const [at, x] of shown) if (x.id === id) out.push({ foods: [id, id], via: "hand", out: next, at });
  }
  for (const [at, x] of shown) for (const [r, a] of byHand.get(x.id) ?? []) if (count.has(a)) out.push({ foods: [a, x.id], via: "hand", out: r.out, at });
  for (const r of parts) {
    if (r.via === "hand") {
      if (r.inputs.every(i => (count.get(i) ?? 0) >= r.inputs.filter(y => y === i).length)) out.push({ foods: r.inputs, via: "hand", out: r.out });
    } else if ((devices.has(r.via) || (isVessel(r.via) && count.has(r.via))) && r.inputs.every(i => count.has(i))) out.push({ foods: r.inputs, via: r.via, out: r.out });
  }
  return out;
}

export function takeStep(p: Puzzle, pos: Pos, step: Step): Pos {
  const loose = [...pos.loose];
  const ice = new Map(pos.ice);
  const used = step.at === undefined ? step.foods : step.foods.slice(0, 1);
  for (const f of isVessel(step.via) ? [...used, step.via] : used) loose.splice(loose.indexOf(f), 1);
  loose.push(step.out);
  if (step.at !== undefined) {
    ice.delete(step.at);
    for (const n of besides(step.at, p.cols, p.cells.length)) {
      const x = ice.get(n);
      if (x?.hidden) ice.set(n, { ...x, hidden: false });
    }
  }
  return { loose, ice };
}

/** The moves left to finish, or null when it cannot be done from here. "lost" means too big to tell. */
export function solve(p: Puzzle, board: PuzzleBoard, limit = 60000): Step[] | null | "lost" {
  const devices = new Set(board.flatMap(x => (x && ITEMS[x.id].kind === "device" ? [x.id] : [])));
  const dead = new Set<string>();
  let looked = 0;
  const go = (pos: Pos): Step[] | null => {
    if (pos.loose.includes(p.dish)) return [];
    const key = [...pos.loose].sort().join() + "|" + [...pos.ice].map(([i, x]) => i + (x.hidden ? "?" : "")).join();
    if (dead.has(key)) return null;
    if (++looked > limit) throw new RangeError();
    // Thawing first finds an answer soonest.
    for (const step of stepsFrom(p, pos, devices).sort((a, b) => Number(b.at !== undefined) - Number(a.at !== undefined))) {
      const rest = go(takeStep(p, pos, step));
      if (rest) return [step, ...rest];
    }
    dead.add(key);
    return null;
  };
  try {
    return go(readPos(board));
  } catch (e) {
    if (e instanceof RangeError) return "lost";
    throw e;
  }
}

export interface Hint {
  /** Squares to nudge: a frozen piece first if there is one, a device last. */
  squares: number[];
  /** The device on this square has to be emptied before the move can be made. */
  takeOut?: number;
}

/** How to show the next move of an answer on the board as it stands. */
export function hintFor(board: PuzzleBoard, step: Step): Hint {
  const need = step.at === undefined ? [...step.foods] : step.foods.slice(0, 1);
  const squares = step.at === undefined ? [] : [step.at];
  const device = step.via === "hand" ? -1 : board.findIndex(x => x?.id === step.via && !x.ice);
  for (const held of board[device]?.hold ?? []) {
    const i = need.indexOf(held);
    if (i < 0) return { squares: [device], takeOut: device };
    need.splice(i, 1);
  }
  for (const f of need) {
    const free = (n: number) => board[n]?.id === f && !board[n]!.ice && !squares.includes(n);
    const i = board.findIndex((x, n) => free(n) && !x!.hold?.length);
    // A bowl with something in it cannot be merged until that is out.
    const full = i < 0 ? board.findIndex((_, n) => free(n)) : -1;
    if (full >= 0) return { squares: [full], takeOut: full };
    if (i < 0) {
      const holder = board.findIndex(x => x?.hold?.includes(f));
      return { squares: [holder], takeOut: holder };
    }
    squares.push(i);
  }
  if (device >= 0) squares.push(device);
  return { squares };
}

/** Share of careless games that happen to win: how forgiving a board is. */
export function luck(p: Puzzle, games: number, rng: () => number): number {
  const board = layOut(p);
  const devices = new Set(board.flatMap(x => (x && ITEMS[x.id].kind === "device" ? [x.id] : [])));
  let won = 0;
  for (let g = 0; g < games; g++) {
    let pos = readPos(board);
    for (;;) {
      if (pos.loose.includes(p.dish)) { won++; break; }
      const steps = stepsFrom(p, pos, devices);
      if (!steps.length) break;
      pos = takeStep(p, pos, steps[Math.floor(rng() * steps.length)]);
    }
  }
  return won / games;
}
