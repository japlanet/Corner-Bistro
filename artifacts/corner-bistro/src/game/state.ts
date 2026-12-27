import { ITEMS, NAMES, isVessel, orderedFrom, unlockLevel } from "./content.ts";

export const COLS = 7;
export const ROWS = 9;
export const CELLS = COLS * ROWS;
export const MAX_GEN_LEVEL = 9;
export const START_STORAGE = 8;
export const MAX_STORAGE = 40;
export const START_TABLES = 3;
export const MAX_TABLES = 5;

export interface Piece {
  /** Unique, so the screen can animate a piece as it moves. */
  uid: number;
  id: string;
  /** Board puzzles only: 1 frozen, 2 hidden. */
  ice?: 1 | 2;
  /** Devices and mixing bowls: what has been put in so far. */
  hold?: string[];
  /** Devices: what is cooking (or done and waiting for a free square). */
  cook?: string;
  /** Devices: a fresh number for each batch, so the progress bar restarts with it. */
  batch?: number;
}

export interface Order {
  uid: number;
  person: number;
  /** For a riddle: the one dish the player has settled on, or nothing yet. */
  items: string[];
  /** A craving instead of a named dish: keys of CLUES in riddles.ts. */
  riddle?: string[];
}

export interface GameState {
  v: 4;
  board: (Piece | null)[];
  storage: Piece[];
  storageCap: number;
  tables: number;
  coins: number;
  level: number;
  /** Customers this level has in all, and how many of them have yet to come in. */
  guests: number;
  waiting: number;
  /** The doors are open. Between levels they stay shut until the player opens up. */
  open: boolean;
  /** Energy at the time `energyAt`; more has come back since. Gifts can take it past the cap. */
  energy: number;
  energyAt: number;
  /** The player has been told about energy. */
  energyShown?: boolean;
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
  /** Dishes just won or unlocked: somebody orders each of these soon. */
  justWon: string[];
  /** Things in the shop the player could afford when last looking, so the red dot only marks news. */
  shopSeen: string[];
  binned: Piece | null;
  /** How often each person has been served. */
  visits: Record<number, number>;
  /** Secret dishes that have been asked for, by place in FAVOURITES. */
  secrets: Record<number, Secret>;
  /** Board puzzles by level: solved ones, and any left half done. */
  puzzles: Record<number, { done?: boolean; board?: (Piece | null)[]; past?: (Piece | null)[][] }>;
  /** Highest level whose puzzle the player has been shown. */
  puzzleSeen: number;
  /** Café looks owned besides the first, and the one showing ("" is the first). */
  looks: string[];
  look: string;
  /** New orders until the next riddle. */
  riddleIn: number;
  /** The level in which a regular last asked for a secret dish. */
  askedAt?: number;
  /** The player has been told about cake stands. */
  standShown?: boolean;
  /** Dishes from an earlier version that the player had already, though their level now comes later. */
  kept?: string[];
  nextUid: number;
}

export interface Secret {
  /** Steps worked out so far; equal to the number of steps when solved. */
  step: number;
  /** Everything tried, newest first. */
  tries: Try[];
  /** Revealed on request for the current step: ingredient ids, or the way it is cooked. */
  hints: string[];
}

export interface Try {
  step: number;
  foods: string[];
  via: string;
  /** How many of the foods belong in this step, belong only in the other step, or are near relatives of one that belongs. */
  right: number;
  elsewhere: number;
  close: number;
  viaRight: boolean;
}

export type GameEvent =
  | { t: "spawn"; uid: number; from: number; to: number }
  | { t: "merge" | "combine"; uid: number; at: number; id: string }
  | { t: "insert"; at: number; id: string }
  /** Added with one tap; `from` is -1 for what came out of storage. */
  | { t: "fill"; at: number; foods: { id: string; from: number }[] }
  | { t: "pour"; uid: number; at: number; id: string }
  | { t: "cook"; at: number }
  | { t: "cooked"; uid: number; from: number; to: number; id: string }
  | { t: "new"; id: string }
  | { t: "full" }
  | { t: "nope" }
  | { t: "move" }
  | { t: "bin" }
  | { t: "store" }
  | { t: "serve"; coins: number; order: number }
  | { t: "level"; level: number; unlocked: string[]; dishes: string[]; coins: number; energy: number; stored: string[] }
  | { t: "open" }
  /** No energy left for a stall. */
  | { t: "tired" }
  | { t: "buy"; stored?: string }
  | { t: "refuse"; at: number; device: string; food: string }
  /** These go together, but not until a later level. */
  | { t: "later"; id: string; level: number }
  /** These two go together, on the prep station. */
  | { t: "together"; a: string; b: string }
  | { t: "sold"; id: string; coins: number }
  | { t: "thaw"; at: number }
  | { t: "regular"; fav: number }
  | { t: "riddle"; person: number; dish: string; clues: string[]; fits: boolean[]; coins: number; energy: number; better: string[] }
  | { t: "tried"; right: boolean }
  | { t: "solved"; fav: number; step: number; done: boolean; coins: number; energy: number };

export interface Result {
  state: GameState;
  events: GameEvent[];
}
export type Rng = () => number;

export const clone = (s: GameState): GameState => structuredClone(s);
export const none = (state: GameState, ...events: GameEvent[]): Result => ({ state, events });
/** Nearest free square to `from`, or -1. Puzzle boards are narrower. */
export function nearestEmpty(board: (Piece | null)[], from: number, cols = COLS): number {
  const r0 = Math.floor(from / cols);
  const c0 = from % cols;
  let best = -1;
  let bestD = Infinity;
  for (let i = 0; i < board.length; i++) {
    if (board[i]) continue;
    const d = (Math.floor(i / cols) - r0) ** 2 + ((i % cols) - c0) ** 2;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

export function discover(s: GameState, id: string, events: GameEvent[]) {
  if (ITEMS[id].kind === "food" && !s.seen.includes(id)) {
    s.seen.push(id);
    events.push({ t: "new", id });
  }
}

/** Is this food's recipe known? Secret dishes and puzzle recipes are not, until solved. */
export function isKnown(s: GameState, id: string): boolean {
  const secret = ITEMS[id].secret;
  if (ITEMS[id].puzzle) return !!s.puzzles[ITEMS[id].puzzle]?.done;
  return !secret || (s.secrets[secret.of]?.step ?? 0) > secret.step;
}

export function make(s: GameState, id: string): Piece {
  const p: Piece = { uid: s.nextUid++, id };
  if (ITEMS[id].kind === "device") p.hold = [];
  return p;
}

/** Can this be cooked now? Its recipe is known and its level has come. */
export const canMake = (s: GameState, id: string): boolean => isKnown(s, id) && (unlockLevel(id) <= s.level || !!s.kept?.includes(id));
/** Can a customer order it now? */
export const onMenu = (s: GameState, id: string): boolean => ITEMS[id].serve && canMake(s, id) && (orderedFrom(id) <= s.level || !!s.kept?.includes(id));

/** Put a piece on the board, or in storage (even over its limit) when there is no room, so that it is never lost. True if it was stored. */
export function place(s: GameState, piece: Piece, near: number): boolean {
  const at = nearestEmpty(s.board, near);
  if (at >= 0) s.board[at] = piece;
  else s.storage.push(piece);
  return at < 0;
}

export function pick<T>(list: T[], weight: (x: T) => number, rng: Rng): T {
  const total = list.reduce((n, x) => n + weight(x), 0);
  let roll = rng() * total;
  for (const x of list) {
    roll -= weight(x);
    if (roll < 0) return x;
  }
  return list[list.length - 1];
}

/** A mixing bowl with something in it already. */
export const begun = (p: Piece | null): boolean => !!p?.hold?.length && isVessel(p.id);

/** Everything loose on the board and in storage. A bowl being filled is not free for anything else. */
export function stock(s: GameState): Record<string, number> {
  const have: Record<string, number> = {};
  for (const p of [...s.board, ...s.storage]) if (p && !begun(p)) have[p.id] = (have[p.id] ?? 0) + 1;
  return have;
}
/** How many customers a level has. */
export const guestsFor = (level: number): number => Math.min(12, 4 + Math.floor((level + 1) / 5));
/** How many of them have been served. */
export const servedHere = (s: GameState): number => s.guests - s.waiting - s.orders.length;
export const PEOPLE = NAMES.length;
