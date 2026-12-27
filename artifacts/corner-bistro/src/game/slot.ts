// Where games are kept on this device: the one being played, the one left behind by starting over,
// and one this version could not read. Every way of losing progress has to get past this file.

import { DOUGH_LEVEL } from "./content.ts";
import type { GameState } from "./state.ts";
import { SAVE_KEY, isHandSave, isOldSave, parseSave } from "./save.ts";

const ASIDE = SAVE_KEY + "-unreadable";
const EARLIER = SAVE_KEY + "-previous";

export const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
/** False if it could not be kept: private browsing, or full storage. Play goes on regardless. */
export const write = (key: string, value: string): boolean => {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
};

/** The text in storage as this copy of the game last knew it, to notice another copy playing on. */
let stored: string | null = null;

/** The text that was kept, or null if there was no room. */
function keep(key: string, s: GameState): string | null {
  const full = JSON.stringify(s);
  if (write(key, full)) return full;
  // Undo steps of half-done puzzles take the most room: if space is short, keep the rest.
  const lean = JSON.stringify({ ...s, puzzles: Object.fromEntries(Object.entries(s.puzzles).map(([k, x]) => [k, { ...x, past: undefined }])) });
  return write(key, lean) ? lean : null;
}

/** False if there was no room. */
export function save(s: GameState): boolean {
  const text = keep(SAVE_KEY, s);
  if (text !== null) stored = text;
  return text !== null;
}

export interface Loaded {
  /** Null if there is no game yet. */
  state: GameState | null;
  /** Equipment an update has added at levels this game had already passed. */
  arrived: string[];
  /** What works differently since this game was saved: dough needs a bowl, or nothing is put together by hand. */
  lesson: "changed" | "prep" | null;
}

export function load(): Loaded {
  const raw = read(SAVE_KEY);
  stored = raw;
  const arrived: string[] = [];
  const state = parseSave(raw, arrived);
  const lesson = !state ? null : state.level >= DOUGH_LEVEL && isOldSave(raw!) ? "changed" : isHandSave(raw!) ? "prep" : null;
  // Never lose progress to a bug: a save this version cannot read is set aside, and picked up again by one that can.
  const aside = read(ASIDE);
  const rescued = parseSave(aside);
  if (rescued && rescued.level > (state?.level ?? 0)) {
    if (save(rescued)) localStorage.removeItem(ASIDE);
    return { state: rescued, arrived, lesson };
  }
  // Played past since: left there, it would come back over a bistro that starts again.
  if (rescued) localStorage.removeItem(ASIDE);
  if (raw && !state && !aside) write(ASIDE, raw);
  return { state, arrived, lesson };
}

/** The game as another tab or window has left it, if one has played on. */
export function changedElsewhere(): GameState | null {
  const now = read(SAVE_KEY);
  if (!now || now === stored) return null;
  const next = parseSave(now);
  if (next) stored = now;
  return next;
}

/** The bistro left behind by starting over. */
export const earlier = (): GameState | null => parseSave(read(EARLIER));

/** Keep this one before starting over, unless a bigger one is there. False if there was no room, and then nothing may be replaced. */
export const leaveBehind = (s: GameState): boolean => (earlier()?.level ?? 0) > s.level || keep(EARLIER, s) !== null;

/** Keep this one where the earlier one was. False if there was no room. */
export const swapWithEarlier = (s: GameState): boolean => keep(EARLIER, s) !== null;
